import type { CoachReport } from "./reports";
import type { MealEntry } from "./schema";

export function mealsToCsv(meals: MealEntry[]): string {
  const header = [
    "loggedAt",
    "contextTag",
    "source",
    "item",
    "quantity",
    "unit",
    "calories",
    "proteinG",
    "carbsG",
    "fatG",
    "fiberG",
    "sodiumMg",
    "confidence",
    "unknown",
  ].join(",");

  const rows = meals.flatMap((meal) =>
    meal.deletedAt
      ? []
      : meal.items.map((item) =>
          [
            meal.loggedAt,
            meal.contextTag,
            meal.source,
            csvEscape(item.name),
            item.quantity,
            item.unit,
            item.nutrients.calories,
            item.nutrients.proteinG,
            item.nutrients.carbsG,
            item.nutrients.fatG,
            item.nutrients.fiberG,
            item.nutrients.sodiumMg,
            item.confidence,
            item.unknown,
          ].join(","),
        ),
  );

  return [header, ...rows].join("\n");
}

export function reportToCsv(report: CoachReport): string {
  const header = [
    "loggedAt",
    "contextTag",
    "item",
    "quantity",
    "unit",
    "calories",
    "proteinG",
    "confidence",
    "unknown",
  ].join(",");
  const rows = report.meals.flatMap((meal) =>
    meal.items.map((item) =>
      [
        meal.loggedAt,
        meal.contextTag,
        csvEscape(item.name),
        item.quantity,
        item.unit,
        item.nutrients.calories,
        item.nutrients.proteinG,
        item.confidence,
        item.unknown,
      ].join(","),
    ),
  );
  return [header, ...rows].join("\n");
}

function csvEscape(value: string): string {
  if (value.includes(",") || value.includes('"')) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}
