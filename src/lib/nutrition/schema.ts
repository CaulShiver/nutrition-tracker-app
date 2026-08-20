export const CONTEXT_TAGS = [
  "home_cooked",
  "restaurant",
  "packaged",
  "mixed",
] as const;

export type ContextTag = (typeof CONTEXT_TAGS)[number];

export const MEAL_SOURCES = ["voice", "text", "photo", "shortcut"] as const;
export type MealSource = (typeof MEAL_SOURCES)[number];

export const INGEST_COMMANDS = ["add", "edit", "delete"] as const;
export type IngestCommand = (typeof INGEST_COMMANDS)[number];

export interface NutrientValues {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  sodiumMg: number;
}

export interface NutrientEstimate extends NutrientValues {
  caloriesLow: number;
  caloriesHigh: number;
  proteinLow: number;
  proteinHigh: number;
}

export interface ParsedItem {
  name: string;
  quantity: number;
  unit: string;
  catalogId?: string;
  rawPhrase: string;
  explicitQuantity: boolean;
}

export interface EstimatedItem extends ParsedItem {
  nutrients: NutrientEstimate;
  confidence: number;
  unknown: boolean;
}

export interface MealCorrection {
  itemIndex?: number;
  field: string;
  previous: unknown;
  next: unknown;
  createdAt: string;
}

export interface MealEntry {
  id: string;
  userId: string;
  loggedAt: string;
  source: MealSource;
  transcript?: string;
  photoRef?: string;
  contextTag: ContextTag;
  items: EstimatedItem[];
  totals: NutrientEstimate;
  confidence: number;
  corrections: MealCorrection[];
  clientRequestId: string;
  deletedAt?: string;
}

export interface UserGoals {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
}

export interface UserProfile {
  id: string;
  displayName: string;
  role: "client" | "coach";
  goals: UserGoals;
  reminderHoursWithoutLog: number;
  coachId?: string;
}

export interface PersonalizationRecord {
  userId: string;
  foodKey: string;
  contextTag: ContextTag;
  defaultQuantity: number;
  defaultUnit: string;
  nutrients: NutrientValues;
  correctionCount: number;
  aliases: string[];
  updatedAt: string;
}

export interface IngestMealInput {
  userId: string;
  clientRequestId: string;
  source: MealSource;
  contextTag: ContextTag;
  transcript?: string;
  items?: ParsedItem[];
  photoRef?: string;
  loggedAt?: string;
}

export interface ItemCorrectionInput {
  itemIndex: number;
  quantity?: number;
  unit?: string;
  name?: string;
  nutrients?: Partial<NutrientValues>;
}

export function emptyNutrients(): NutrientValues {
  return {
    calories: 0,
    proteinG: 0,
    carbsG: 0,
    fatG: 0,
    fiberG: 0,
    sodiumMg: 0,
  };
}

export function scaleNutrients(
  nutrients: NutrientValues,
  factor: number,
): NutrientValues {
  return {
    calories: nutrients.calories * factor,
    proteinG: nutrients.proteinG * factor,
    carbsG: nutrients.carbsG * factor,
    fatG: nutrients.fatG * factor,
    fiberG: nutrients.fiberG * factor,
    sodiumMg: nutrients.sodiumMg * factor,
  };
}

export function addNutrients(
  left: NutrientValues,
  right: NutrientValues,
): NutrientValues {
  return {
    calories: left.calories + right.calories,
    proteinG: left.proteinG + right.proteinG,
    carbsG: left.carbsG + right.carbsG,
    fatG: left.fatG + right.fatG,
    fiberG: left.fiberG + right.fiberG,
    sodiumMg: left.sodiumMg + right.sodiumMg,
  };
}

export function roundNutrients(nutrients: NutrientValues): NutrientValues {
  return {
    calories: Math.round(nutrients.calories),
    proteinG: round1(nutrients.proteinG),
    carbsG: round1(nutrients.carbsG),
    fatG: round1(nutrients.fatG),
    fiberG: round1(nutrients.fiberG),
    sodiumMg: Math.round(nutrients.sodiumMg),
  };
}

export function foodKey(name: string, catalogId?: string): string {
  return (catalogId ?? name).trim().toLowerCase().replace(/\s+/g, "_");
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function isContextTag(value: string): value is ContextTag {
  return (CONTEXT_TAGS as readonly string[]).includes(value);
}

export function isMealSource(value: string): value is MealSource {
  return (MEAL_SOURCES as readonly string[]).includes(value);
}

export function assertNever(value: never, label: string): never {
  throw new Error(`Unhandled ${label}: ${String(value)}`);
}
