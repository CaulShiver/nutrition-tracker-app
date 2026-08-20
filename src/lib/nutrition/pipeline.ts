import { randomUUID } from "node:crypto";
import { estimateItems, mealConfidence, totalItems, withRange, contextModifier } from "./estimate";
import { parseTranscript } from "./parse";
import {
  applyPersonalization,
  lookupPersonalization,
  recordFromCorrection,
} from "./personalize";
import {
  foodKey,
  roundNutrients,
  scaleNutrients,
  type EstimatedItem,
  type IngestMealInput,
  type ItemCorrectionInput,
  type MealCorrection,
  type MealEntry,
  type PersonalizationRecord,
} from "./schema";

export interface NutritionStore {
  meals: MealEntry[];
  personalization: PersonalizationRecord[];
}

export interface IngestResult {
  meal?: MealEntry;
  duplicate: boolean;
  command: "add" | "edit" | "delete";
  deleted?: MealEntry;
}

export function createStore(): NutritionStore {
  return { meals: [], personalization: [] };
}

export function ingestMeal(
  store: NutritionStore,
  input: IngestMealInput,
): IngestResult {
  const existing = store.meals.find(
    (meal) =>
      meal.userId === input.userId &&
      meal.clientRequestId === input.clientRequestId,
  );
  if (existing) {
    return { meal: existing, duplicate: true, command: "add" };
  }

  const parsed = input.transcript
    ? parseTranscript(input.transcript)
    : { command: "add" as const, items: input.items ?? [] };

  if (parsed.command === "delete") {
    const last = lastActiveMeal(store, input.userId);
    if (last) {
      last.deletedAt = input.loggedAt ?? new Date().toISOString();
    }
    return { duplicate: false, command: "delete", deleted: last };
  }

  if (parsed.command === "edit") {
    const last = lastActiveMeal(store, input.userId);
    if (!last) {
      return { duplicate: false, command: "edit" };
    }
    const estimated = personalizeItems(
      store,
      input.userId,
      estimateItems(parsed.items, last.contextTag),
      last.contextTag,
    );
    if (estimated[0]) {
      applyItemReplacement(store, last, 0, estimated[0]);
    }
    return { meal: last, duplicate: false, command: "edit" };
  }

  const estimated = personalizeItems(
    store,
    input.userId,
    estimateItems(parsed.items, input.contextTag),
    input.contextTag,
  );
  const meal: MealEntry = {
    id: randomUUID(),
    userId: input.userId,
    loggedAt: input.loggedAt ?? new Date().toISOString(),
    source: input.source,
    transcript: input.transcript,
    photoRef: input.photoRef,
    contextTag: input.contextTag,
    items: estimated,
    totals: totalItems(estimated),
    confidence: mealConfidence(estimated),
    corrections: [],
    clientRequestId: input.clientRequestId,
  };
  store.meals.push(meal);
  return { meal, duplicate: false, command: "add" };
}

export function correctMeal(
  store: NutritionStore,
  mealId: string,
  patch: ItemCorrectionInput,
): MealEntry | undefined {
  const meal = store.meals.find((entry) => entry.id === mealId);
  if (!meal || meal.deletedAt) {
    return undefined;
  }
  const item = meal.items[patch.itemIndex];
  if (!item) {
    return undefined;
  }

  const previous = structuredClone(item);
  if (patch.name) {
    item.name = patch.name;
  }
  if (patch.unit) {
    item.unit = patch.unit;
  }
  if (patch.quantity !== undefined && patch.quantity > 0 && item.quantity > 0) {
    const scaled = scaleNutrients(item.nutrients, patch.quantity / item.quantity);
    const modifier = contextModifier(meal.contextTag);
    item.quantity = patch.quantity;
    item.nutrients = withRange(roundNutrients(scaled), modifier.relativeError, modifier.proteinError);
  }
  if (patch.nutrients) {
    const merged = {
      ...item.nutrients,
      ...patch.nutrients,
    };
    const modifier = contextModifier(meal.contextTag);
    item.nutrients = withRange(roundNutrients(merged), modifier.relativeError, modifier.proteinError);
  }

  const correction: MealCorrection = {
    itemIndex: patch.itemIndex,
    field: Object.keys(patch)
      .filter((key) => key !== "itemIndex")
      .join(","),
    previous,
    next: structuredClone(item),
    createdAt: new Date().toISOString(),
  };
  meal.corrections.push(correction);
  meal.totals = totalItems(meal.items);
  meal.confidence = mealConfidence(meal.items);
  upsertPersonalization(store, meal.userId, item, meal.contextTag);
  return meal;
}

export function deleteMeal(
  store: NutritionStore,
  mealId: string,
): MealEntry | undefined {
  const meal = store.meals.find((entry) => entry.id === mealId);
  if (!meal) {
    return undefined;
  }
  meal.deletedAt = new Date().toISOString();
  return meal;
}

export function activeMeals(store: NutritionStore, userId: string): MealEntry[] {
  return store.meals.filter((meal) => meal.userId === userId && !meal.deletedAt);
}

function lastActiveMeal(
  store: NutritionStore,
  userId: string,
): MealEntry | undefined {
  const meals = activeMeals(store, userId);
  return meals[meals.length - 1];
}

function personalizeItems(
  store: NutritionStore,
  userId: string,
  items: EstimatedItem[],
  contextTag: MealEntry["contextTag"],
): EstimatedItem[] {
  return items.map((item) =>
    applyPersonalization(
      item,
      lookupPersonalization(store.personalization, userId, item, contextTag),
      contextTag,
    ),
  );
}

function applyItemReplacement(
  store: NutritionStore,
  meal: MealEntry,
  itemIndex: number,
  next: EstimatedItem,
): void {
  const previous = meal.items[itemIndex];
  meal.items[itemIndex] = next;
  meal.corrections.push({
    itemIndex,
    field: "replace",
    previous,
    next,
    createdAt: new Date().toISOString(),
  });
  meal.totals = totalItems(meal.items);
  meal.confidence = mealConfidence(meal.items);
  upsertPersonalization(store, meal.userId, next, meal.contextTag);
}

function upsertPersonalization(
  store: NutritionStore,
  userId: string,
  item: EstimatedItem,
  contextTag: MealEntry["contextTag"],
): void {
  const key = foodKey(item.name, item.catalogId);
  const index = store.personalization.findIndex(
    (record) =>
      record.userId === userId &&
      record.foodKey === key &&
      record.contextTag === contextTag,
  );
  const previous = index >= 0 ? store.personalization[index] : undefined;
  const next = recordFromCorrection({
    userId,
    item,
    previous: previous ? { ...previous, contextTag } : { ...recordStub(userId, contextTag), foodKey: key },
  });
  next.contextTag = contextTag;
  if (index >= 0) {
    store.personalization[index] = next;
  } else {
    store.personalization.push(next);
  }
}

function recordStub(
  userId: string,
  contextTag: MealEntry["contextTag"],
): PersonalizationRecord {
  return {
    userId,
    foodKey: "",
    contextTag,
    defaultQuantity: 1,
    defaultUnit: "each",
    nutrients: {
      calories: 0,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      fiberG: 0,
      sodiumMg: 0,
    },
    correctionCount: 0,
    aliases: [],
    updatedAt: new Date().toISOString(),
  };
}
