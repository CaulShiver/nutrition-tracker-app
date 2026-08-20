import { catalogById } from "./catalog";
import {
  addNutrients,
  assertNever,
  emptyNutrients,
  roundNutrients,
  scaleNutrients,
  type ContextTag,
  type EstimatedItem,
  type NutrientEstimate,
  type NutrientValues,
  type ParsedItem,
} from "./schema";

export interface ContextModifier {
  calorieScale: number;
  fatScale: number;
  sodiumScale: number;
  relativeError: number;
  proteinError: number;
}

export function contextModifier(tag: ContextTag): ContextModifier {
  switch (tag) {
    case "packaged":
      return {
        calorieScale: 1,
        fatScale: 1,
        sodiumScale: 1,
        relativeError: 0.2,
        proteinError: 0.15,
      };
    case "home_cooked":
      return {
        calorieScale: 1.12,
        fatScale: 1.12,
        sodiumScale: 1,
        relativeError: 0.25,
        proteinError: 0.2,
      };
    case "mixed":
      return {
        calorieScale: 1.18,
        fatScale: 1.15,
        sodiumScale: 1.1,
        relativeError: 0.35,
        proteinError: 0.25,
      };
    case "restaurant":
      return {
        calorieScale: 1.35,
        fatScale: 1.25,
        sodiumScale: 1.3,
        relativeError: 0.8,
        proteinError: 0.4,
      };
    default:
      return assertNever(tag, "context tag");
  }
}

const UNKNOWN_BASE: NutrientValues = {
  calories: 350,
  proteinG: 8,
  carbsG: 40,
  fatG: 16,
  fiberG: 2,
  sodiumMg: 400,
};

export function estimateItems(
  items: ParsedItem[],
  contextTag: ContextTag,
): EstimatedItem[] {
  return items.map((item) => estimateItem(item, contextTag));
}

export function estimateItem(
  item: ParsedItem,
  contextTag: ContextTag,
): EstimatedItem {
  const catalogEntry = item.catalogId ? catalogById(item.catalogId) : undefined;
  const modifier = contextModifier(contextTag);

  if (!catalogEntry) {
    const ranged = withRange(UNKNOWN_BASE, 0.7, 0.5);
    return {
      ...item,
      nutrients: ranged,
      confidence: 0.25,
      unknown: true,
    };
  }

  const factor = item.quantity / catalogEntry.servingQty;
  const scaled = scaleNutrients(catalogEntry.nutrients, factor);
  const adjusted: NutrientValues = {
    calories: scaled.calories * modifier.calorieScale,
    proteinG: scaled.proteinG,
    carbsG: scaled.carbsG,
    fatG: scaled.fatG * modifier.fatScale,
    fiberG: scaled.fiberG,
    sodiumMg: scaled.sodiumMg * modifier.sodiumScale,
  };
  const rounded = roundNutrients(adjusted);

  return {
    ...item,
    nutrients: withRange(rounded, modifier.relativeError, modifier.proteinError),
    confidence: Number((1 - modifier.relativeError / 2).toFixed(2)),
    unknown: false,
  };
}

export function withRange(
  nutrients: NutrientValues,
  calorieError: number,
  proteinError: number,
): NutrientEstimate {
  const rounded = roundNutrients(nutrients);
  return {
    ...rounded,
    caloriesLow: Math.round(rounded.calories * (1 - calorieError)),
    caloriesHigh: Math.round(rounded.calories * (1 + calorieError)),
    proteinLow: Math.round(rounded.proteinG * (1 - proteinError) * 10) / 10,
    proteinHigh: Math.round(rounded.proteinG * (1 + proteinError) * 10) / 10,
  };
}

export function totalItems(items: EstimatedItem[]): NutrientEstimate {
  const summed = items.reduce(
    (acc, item) => addNutrients(acc, item.nutrients),
    emptyNutrients(),
  );
  const calorieLows = items.reduce((sum, item) => sum + item.nutrients.caloriesLow, 0);
  const calorieHighs = items.reduce(
    (sum, item) => sum + item.nutrients.caloriesHigh,
    0,
  );
  const proteinLows = items.reduce((sum, item) => sum + item.nutrients.proteinLow, 0);
  const proteinHighs = items.reduce(
    (sum, item) => sum + item.nutrients.proteinHigh,
    0,
  );
  const rounded = roundNutrients(summed);
  return {
    ...rounded,
    caloriesLow: Math.round(calorieLows),
    caloriesHigh: Math.round(calorieHighs),
    proteinLow: Math.round(proteinLows * 10) / 10,
    proteinHigh: Math.round(proteinHighs * 10) / 10,
  };
}

export function mealConfidence(items: EstimatedItem[]): number {
  if (items.length === 0) {
    return 0;
  }
  const sum = items.reduce((acc, item) => acc + item.confidence, 0);
  return Number((sum / items.length).toFixed(2));
}
