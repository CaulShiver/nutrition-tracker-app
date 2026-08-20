export type ContextTag = 'home-cooked' | 'restaurant' | 'packaged' | 'mixed';

export type MealSource = 'voice' | 'text' | 'photo';

export interface Nutrients {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sodium: number;
}

export interface FoodDefinition {
  /** Canonical food key. */
  name: string;
  /** Alternate spoken names / plurals that map to this food. */
  aliases: string[];
  /** Nutrients for a single default portion (see portionLabel). */
  perPortion: Nutrients;
  /** Human-readable description of one portion, e.g. "1 egg" or "1 cup". */
  portionLabel: string;
}

export interface ParsedItem {
  /** Canonical food key, or null when the phrase was not recognized. */
  food: string | null;
  /** Raw phrase captured from the transcript. */
  phrase: string;
  quantity: number;
  recognized: boolean;
}

export interface EstimatedItem extends ParsedItem {
  nutrients: Nutrients;
}

export interface MealEstimate {
  items: EstimatedItem[];
  totals: Nutrients;
  /** 0..1, fraction of the estimate backed by recognized foods. */
  confidence: number;
}

export interface MealInput {
  transcript: string;
  contextTag: ContextTag;
  source: MealSource;
  /** ISO date (YYYY-MM-DD). Defaults to today (UTC) when omitted. */
  date?: string;
}

export interface Meal extends MealEstimate {
  id: string;
  date: string;
  loggedAt: string;
  transcript: string;
  contextTag: ContextTag;
  source: MealSource;
}

export interface DailySummary {
  date: string;
  mealCount: number;
  totals: Nutrients;
  meals: Meal[];
}

export interface CorrectionInput {
  food: string;
  contextTag: ContextTag;
  /** The user-reported true calories for one portion in this context. */
  actualCalories: number;
  /** The estimate that was shown to the user for one portion. */
  estimatedCalories: number;
}
