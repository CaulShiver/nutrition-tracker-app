import type { EstimatedItem, MealEntry, NutrientEstimate } from "./schema";

export interface CoachReportItem {
  name: string;
  quantity: number;
  unit: string;
  nutrients: NutrientEstimate;
  confidence: number;
  unknown: boolean;
  contextTag: MealEntry["contextTag"];
}

export interface CoachMealSummary {
  id: string;
  loggedAt: string;
  source: MealEntry["source"];
  contextTag: MealEntry["contextTag"];
  items: CoachReportItem[];
  totals: NutrientEstimate;
  confidence: number;
}

export interface CoachReport {
  userId: string;
  from: string;
  to: string;
  meals: CoachMealSummary[];
  totals: NutrientEstimate;
  loggingDays: number;
  restaurantMealCount: number;
  unknownItemCount: number;
}

const FORBIDDEN_REPORT_KEYS = [
  "transcript",
  "photoRef",
  "audio",
  "audioBytes",
  "photoBytes",
  "rawAudio",
] as const;

export function toCoachReport(
  meals: MealEntry[],
  range: { userId: string; from: string; to: string },
): CoachReport {
  const visible = meals.filter((meal) => !meal.deletedAt);
  const summaries = visible.map(toCoachMealSummary);
  const totals = rollupTotals(summaries.map((meal) => meal.totals));
  const days = new Set(visible.map((meal) => meal.loggedAt.slice(0, 10)));

  return {
    userId: range.userId,
    from: range.from,
    to: range.to,
    meals: summaries,
    totals,
    loggingDays: days.size,
    restaurantMealCount: visible.filter((meal) => meal.contextTag === "restaurant")
      .length,
    unknownItemCount: visible.reduce(
      (count, meal) => count + meal.items.filter((item) => item.unknown).length,
      0,
    ),
  };
}

export function toCoachMealSummary(meal: MealEntry): CoachMealSummary {
  return {
    id: meal.id,
    loggedAt: meal.loggedAt,
    source: meal.source,
    contextTag: meal.contextTag,
    items: meal.items.map((item) => toCoachItem(item, meal.contextTag)),
    totals: meal.totals,
    confidence: meal.confidence,
  };
}

function toCoachItem(
  item: EstimatedItem,
  contextTag: MealEntry["contextTag"],
): CoachReportItem {
  return {
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    nutrients: item.nutrients,
    confidence: item.confidence,
    unknown: item.unknown,
    contextTag,
  };
}

export function assertReportPrivacy(report: CoachReport): void {
  const serialized = JSON.stringify(report);
  for (const key of FORBIDDEN_REPORT_KEYS) {
    if (serialized.includes(`"${key}"`)) {
      throw new Error(`Coach report leaked private field: ${key}`);
    }
  }
}

export function containsForbiddenReportKeys(value: unknown): string[] {
  const blob = JSON.stringify(value);
  return FORBIDDEN_REPORT_KEYS.filter((key) => blob.includes(`"${key}"`));
}

function rollupTotals(totals: NutrientEstimate[]): NutrientEstimate {
  if (totals.length === 0) {
    return {
      calories: 0,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      fiberG: 0,
      sodiumMg: 0,
      caloriesLow: 0,
      caloriesHigh: 0,
      proteinLow: 0,
      proteinHigh: 0,
    };
  }

  return totals.reduce((acc, next) => ({
    calories: acc.calories + next.calories,
    proteinG: Math.round((acc.proteinG + next.proteinG) * 10) / 10,
    carbsG: Math.round((acc.carbsG + next.carbsG) * 10) / 10,
    fatG: Math.round((acc.fatG + next.fatG) * 10) / 10,
    fiberG: Math.round((acc.fiberG + next.fiberG) * 10) / 10,
    sodiumMg: acc.sodiumMg + next.sodiumMg,
    caloriesLow: acc.caloriesLow + next.caloriesLow,
    caloriesHigh: acc.caloriesHigh + next.caloriesHigh,
    proteinLow: Math.round((acc.proteinLow + next.proteinLow) * 10) / 10,
    proteinHigh: Math.round((acc.proteinHigh + next.proteinHigh) * 10) / 10,
  }));
}
