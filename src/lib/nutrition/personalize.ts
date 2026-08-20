import {
  foodKey,
  roundNutrients,
  scaleNutrients,
  type ContextTag,
  type EstimatedItem,
  type NutrientValues,
  type PersonalizationRecord,
} from "./schema";
import { contextModifier, withRange } from "./estimate";

export function personalizationWeight(correctionCount: number): number {
  return Math.min(0.85, 0.35 + 0.25 * correctionCount);
}

export function applyPersonalization(
  item: EstimatedItem,
  record: PersonalizationRecord | undefined,
  contextTag: ContextTag,
): EstimatedItem {
  if (!record || record.correctionCount < 1) {
    return item;
  }

  const weight = personalizationWeight(record.correctionCount);
  const modifier = contextModifier(contextTag);
  const catalogPerServing = item.quantity === 0
    ? item.nutrients
    : scaleNutrients(item.nutrients, 1 / item.quantity);
  const blendedPerUnit: NutrientValues = {
    calories:
      catalogPerServing.calories * (1 - weight) +
      record.nutrients.calories * weight,
    proteinG:
      catalogPerServing.proteinG * (1 - weight) +
      record.nutrients.proteinG * weight,
    carbsG:
      catalogPerServing.carbsG * (1 - weight) + record.nutrients.carbsG * weight,
    fatG: catalogPerServing.fatG * (1 - weight) + record.nutrients.fatG * weight,
    fiberG:
      catalogPerServing.fiberG * (1 - weight) + record.nutrients.fiberG * weight,
    sodiumMg:
      catalogPerServing.sodiumMg * (1 - weight) +
      record.nutrients.sodiumMg * weight,
  };

  const quantity = item.explicitQuantity ? item.quantity : record.defaultQuantity;
  const blended = roundNutrients(scaleNutrients(blendedPerUnit, quantity));

  return {
    ...item,
    quantity,
    unit: record.defaultUnit || item.unit,
    nutrients: withRange(blended, modifier.relativeError, modifier.proteinError),
    confidence: Number(Math.min(0.92, item.confidence + 0.08 * record.correctionCount).toFixed(2)),
  };
}

export function recordFromCorrection(input: {
  userId: string;
  item: EstimatedItem;
  previous?: PersonalizationRecord;
  now?: string;
}): PersonalizationRecord {
  const { userId, item, previous } = input;
  const now = input.now ?? new Date().toISOString();
  const perUnit = scaleNutrients(item.nutrients, 1 / Math.max(item.quantity, 0.01));
  const correctionCount = (previous?.correctionCount ?? 0) + 1;
  const aliases = new Set(previous?.aliases ?? []);
  aliases.add(item.name.toLowerCase());
  if (item.rawPhrase) {
    aliases.add(item.rawPhrase.toLowerCase());
  }

  return {
    userId,
    foodKey: foodKey(item.name, item.catalogId),
    contextTag: previous?.contextTag ?? "home_cooked",
    defaultQuantity: item.quantity,
    defaultUnit: item.unit,
    nutrients: roundNutrients(perUnit),
    correctionCount,
    aliases: [...aliases],
    updatedAt: now,
  };
}

export function lookupPersonalization(
  records: PersonalizationRecord[],
  userId: string,
  item: EstimatedItem,
  contextTag: ContextTag,
): PersonalizationRecord | undefined {
  const key = foodKey(item.name, item.catalogId);
  return records.find(
    (record) =>
      record.userId === userId &&
      record.foodKey === key &&
      record.contextTag === contextTag,
  );
}
