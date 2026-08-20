import { findFood } from './foods.js';
import { parseTranscript } from './parser.js';
import type {
  ContextTag,
  EstimatedItem,
  MealEstimate,
  Nutrients,
  ParsedItem,
} from './types.js';
import type { PersonalizationStore } from './personalization.js';

/**
 * Context multipliers applied to the rule-based baseline. Restaurant and
 * packaged foods trend higher in calories/fat/sodium than home-cooked
 * equivalents (PRD: context tags adjust estimation).
 */
const CONTEXT_MULTIPLIERS: Record<ContextTag, Partial<Nutrients> & { all?: number }> = {
  'home-cooked': { all: 1 },
  restaurant: { calories: 1.25, fat: 1.35, sodium: 1.5 },
  packaged: { calories: 1.1, sodium: 1.4 },
  mixed: { calories: 1.12, fat: 1.15, sodium: 1.25 },
};

const EMPTY_NUTRIENTS: Nutrients = {
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  fiber: 0,
  sodium: 0,
};

function round(n: number): number {
  return Math.round(n * 10) / 10;
}

function scale(base: Nutrients, factor: number): Nutrients {
  return {
    calories: base.calories * factor,
    protein: base.protein * factor,
    carbs: base.carbs * factor,
    fat: base.fat * factor,
    fiber: base.fiber * factor,
    sodium: base.sodium * factor,
  };
}

function applyContext(base: Nutrients, contextTag: ContextTag): Nutrients {
  const mult = CONTEXT_MULTIPLIERS[contextTag];
  const factorFor = (key: keyof Nutrients): number => mult[key] ?? mult.all ?? 1;
  return {
    calories: base.calories * factorFor('calories'),
    protein: base.protein * factorFor('protein'),
    carbs: base.carbs * factorFor('carbs'),
    fat: base.fat * factorFor('fat'),
    fiber: base.fiber * factorFor('fiber'),
    sodium: base.sodium * factorFor('sodium'),
  };
}

function sum(a: Nutrients, b: Nutrients): Nutrients {
  return {
    calories: a.calories + b.calories,
    protein: a.protein + b.protein,
    carbs: a.carbs + b.carbs,
    fat: a.fat + b.fat,
    fiber: a.fiber + b.fiber,
    sodium: a.sodium + b.sodium,
  };
}

function roundNutrients(n: Nutrients): Nutrients {
  return {
    calories: round(n.calories),
    protein: round(n.protein),
    carbs: round(n.carbs),
    fat: round(n.fat),
    fiber: round(n.fiber),
    sodium: round(n.sodium),
  };
}

function estimateItem(
  item: ParsedItem,
  contextTag: ContextTag,
  personalization?: PersonalizationStore,
): EstimatedItem {
  if (!item.recognized || item.food === null) {
    return { ...item, nutrients: { ...EMPTY_NUTRIENTS } };
  }
  const food = findFood(item.food);
  if (!food) {
    return { ...item, recognized: false, nutrients: { ...EMPTY_NUTRIENTS } };
  }

  const base = scale(food.perPortion, item.quantity);
  const contextual = applyContext(base, contextTag);
  const personalMultiplier = personalization?.getMultiplier(food.name, contextTag) ?? 1;
  const personalized = scale(contextual, personalMultiplier);

  return { ...item, nutrients: roundNutrients(personalized) };
}

export function estimateMeal(
  transcript: string,
  contextTag: ContextTag,
  personalization?: PersonalizationStore,
): MealEstimate {
  const parsed = parseTranscript(transcript);
  const items = parsed.map((item) => estimateItem(item, contextTag, personalization));

  const totals = roundNutrients(
    items.reduce<Nutrients>((acc, item) => sum(acc, item.nutrients), { ...EMPTY_NUTRIENTS }),
  );

  const recognizedCount = items.filter((i) => i.recognized).length;
  const confidence = items.length === 0 ? 0 : round(recognizedCount / items.length);

  return { items, totals, confidence };
}
