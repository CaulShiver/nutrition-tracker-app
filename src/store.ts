import { randomUUID } from 'node:crypto';
import { estimateMeal } from './estimator.js';
import { PersonalizationStore } from './personalization.js';
import type {
  CorrectionInput,
  DailySummary,
  Meal,
  MealInput,
  Nutrients,
} from './types.js';

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyTotals(): Nutrients {
  return { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sodium: 0 };
}

/**
 * In-memory persistence for the MVP. Keeps logged meals and the personalization
 * store together so a correction immediately affects future estimates.
 */
export class NutritionStore {
  private readonly meals: Meal[] = [];
  readonly personalization = new PersonalizationStore();

  logMeal(input: MealInput): Meal {
    const estimate = estimateMeal(input.transcript, input.contextTag, this.personalization);
    const meal: Meal = {
      id: randomUUID(),
      date: input.date ?? todayUtc(),
      loggedAt: new Date().toISOString(),
      transcript: input.transcript,
      contextTag: input.contextTag,
      source: input.source,
      ...estimate,
    };
    this.meals.push(meal);
    return meal;
  }

  listMeals(date?: string): Meal[] {
    if (!date) {
      return [...this.meals];
    }
    return this.meals.filter((m) => m.date === date);
  }

  dailySummary(date?: string): DailySummary {
    const targetDate = date ?? todayUtc();
    const meals = this.listMeals(targetDate);
    const totals = meals.reduce<Nutrients>((acc, meal) => {
      return {
        calories: Math.round((acc.calories + meal.totals.calories) * 10) / 10,
        protein: Math.round((acc.protein + meal.totals.protein) * 10) / 10,
        carbs: Math.round((acc.carbs + meal.totals.carbs) * 10) / 10,
        fat: Math.round((acc.fat + meal.totals.fat) * 10) / 10,
        fiber: Math.round((acc.fiber + meal.totals.fiber) * 10) / 10,
        sodium: Math.round((acc.sodium + meal.totals.sodium) * 10) / 10,
      };
    }, emptyTotals());

    return { date: targetDate, mealCount: meals.length, totals, meals };
  }

  applyCorrection(correction: CorrectionInput): number {
    return this.personalization.applyCorrection(correction);
  }

  reset(): void {
    this.meals.length = 0;
    this.personalization.reset();
  }
}
