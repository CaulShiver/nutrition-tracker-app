import type { MealEntry, NutrientEstimate, UserGoals } from "./schema";

export interface DaySummary {
  date: string;
  mealCount: number;
  totals: NutrientEstimate;
  vsGoals: GoalDelta;
  contextCounts: Record<MealEntry["contextTag"], number>;
  hasLog: boolean;
  reminderDue: boolean;
}

export interface WeekSummary {
  from: string;
  to: string;
  days: DaySummary[];
  totals: NutrientEstimate;
  loggingStreak: number;
  missedDays: string[];
  restaurantHeavyDays: string[];
  proteinShortDays: string[];
}

export interface GoalDelta {
  calories: number;
  proteinG: number;
  caloriesRatio: number;
  proteinRatio: number;
}

export function summarizeDay(
  meals: MealEntry[],
  date: string,
  goals: UserGoals,
  now = new Date(),
): DaySummary {
  const ofDay = meals.filter(
    (meal) => !meal.deletedAt && meal.loggedAt.startsWith(date),
  );
  const totals = ofDay.reduce(
    (acc, meal) => addEstimates(acc, meal.totals),
    emptyEstimate(),
  );
  const contextCounts = {
    home_cooked: 0,
    restaurant: 0,
    packaged: 0,
    mixed: 0,
  } as Record<MealEntry["contextTag"], number>;
  for (const meal of ofDay) {
    contextCounts[meal.contextTag] += 1;
  }

  const hasLog = ofDay.length > 0;
  const isToday = date === isoDate(now);
  const hours = now.getHours() + now.getMinutes() / 60;

  return {
    date,
    mealCount: ofDay.length,
    totals,
    vsGoals: {
      calories: totals.calories - goals.calories,
      proteinG: Math.round((totals.proteinG - goals.proteinG) * 10) / 10,
      caloriesRatio: ratio(totals.calories, goals.calories),
      proteinRatio: ratio(totals.proteinG, goals.proteinG),
    },
    contextCounts,
    hasLog,
    reminderDue: isToday && !hasLog && hours >= 14,
  };
}

export function summarizeWeek(
  meals: MealEntry[],
  from: string,
  goals: UserGoals,
): WeekSummary {
  const days: DaySummary[] = [];
  const start = new Date(`${from}T00:00:00.000Z`);
  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + offset);
    const key = isoDate(date);
    days.push(summarizeDay(meals, key, goals, date));
  }

  const totals = days.reduce(
    (acc, day) => addEstimates(acc, day.totals),
    emptyEstimate(),
  );
  const missedDays = days.filter((day) => !day.hasLog).map((day) => day.date);
  const restaurantHeavyDays = days
    .filter((day) => day.contextCounts.restaurant >= 2)
    .map((day) => day.date);
  const proteinShortDays = days
    .filter((day) => day.hasLog && day.vsGoals.proteinRatio < 0.8)
    .map((day) => day.date);

  return {
    from,
    to: days[6]?.date ?? from,
    days,
    totals,
    loggingStreak: streak(days),
    missedDays,
    restaurantHeavyDays,
    proteinShortDays,
  };
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function streak(days: DaySummary[]): number {
  let count = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (!days[i]?.hasLog) {
      break;
    }
    count += 1;
  }
  return count;
}

function ratio(value: number, goal: number): number {
  if (goal === 0) {
    return 0;
  }
  return Math.round((value / goal) * 100) / 100;
}

function emptyEstimate(): NutrientEstimate {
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

function addEstimates(
  left: NutrientEstimate,
  right: NutrientEstimate,
): NutrientEstimate {
  return {
    calories: left.calories + right.calories,
    proteinG: Math.round((left.proteinG + right.proteinG) * 10) / 10,
    carbsG: Math.round((left.carbsG + right.carbsG) * 10) / 10,
    fatG: Math.round((left.fatG + right.fatG) * 10) / 10,
    fiberG: Math.round((left.fiberG + right.fiberG) * 10) / 10,
    sodiumMg: left.sodiumMg + right.sodiumMg,
    caloriesLow: left.caloriesLow + right.caloriesLow,
    caloriesHigh: left.caloriesHigh + right.caloriesHigh,
    proteinLow: Math.round((left.proteinLow + right.proteinLow) * 10) / 10,
    proteinHigh: Math.round((left.proteinHigh + right.proteinHigh) * 10) / 10,
  };
}
