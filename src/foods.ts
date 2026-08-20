import type { FoodDefinition } from './types.js';

/**
 * A small, hand-curated food table used by the rule-based estimation baseline.
 * Values are approximate per-portion figures and exist to exercise the logging
 * and estimation flow described in PRD.md, not to be a nutrition authority.
 */
export const FOODS: FoodDefinition[] = [
  {
    name: 'egg',
    aliases: ['egg', 'eggs'],
    portionLabel: '1 large egg',
    perPortion: { calories: 72, protein: 6.3, carbs: 0.4, fat: 4.8, fiber: 0, sodium: 71 },
  },
  {
    name: 'oatmeal',
    aliases: ['oatmeal', 'oats', 'porridge', 'bowl of oatmeal'],
    portionLabel: '1 cup cooked',
    perPortion: { calories: 158, protein: 6, carbs: 27, fat: 3.2, fiber: 4, sodium: 115 },
  },
  {
    name: 'milk',
    aliases: ['milk', 'glass of milk'],
    portionLabel: '1 cup',
    perPortion: { calories: 122, protein: 8, carbs: 12, fat: 4.8, fiber: 0, sodium: 115 },
  },
  {
    name: 'banana',
    aliases: ['banana', 'bananas'],
    portionLabel: '1 medium banana',
    perPortion: { calories: 105, protein: 1.3, carbs: 27, fat: 0.4, fiber: 3.1, sodium: 1 },
  },
  {
    name: 'apple',
    aliases: ['apple', 'apples'],
    portionLabel: '1 medium apple',
    perPortion: { calories: 95, protein: 0.5, carbs: 25, fat: 0.3, fiber: 4.4, sodium: 2 },
  },
  {
    name: 'chicken breast',
    aliases: ['chicken breast', 'chicken', 'grilled chicken'],
    portionLabel: '1 breast (~170g)',
    perPortion: { calories: 281, protein: 53, carbs: 0, fat: 6.1, fiber: 0, sodium: 125 },
  },
  {
    name: 'rice',
    aliases: ['rice', 'white rice', 'bowl of rice', 'cup of rice'],
    portionLabel: '1 cup cooked',
    perPortion: { calories: 205, protein: 4.3, carbs: 45, fat: 0.4, fiber: 0.6, sodium: 2 },
  },
  {
    name: 'salmon',
    aliases: ['salmon', 'salmon fillet'],
    portionLabel: '1 fillet (~150g)',
    perPortion: { calories: 280, protein: 39, carbs: 0, fat: 12.5, fiber: 0, sodium: 86 },
  },
  {
    name: 'broccoli',
    aliases: ['broccoli'],
    portionLabel: '1 cup',
    perPortion: { calories: 55, protein: 3.7, carbs: 11, fat: 0.6, fiber: 5.1, sodium: 33 },
  },
  {
    name: 'bread',
    aliases: ['bread', 'slice of bread', 'toast'],
    portionLabel: '1 slice',
    perPortion: { calories: 79, protein: 2.7, carbs: 14, fat: 1, fiber: 1.1, sodium: 147 },
  },
  {
    name: 'coffee',
    aliases: ['coffee', 'black coffee', 'cup of coffee'],
    portionLabel: '1 cup',
    perPortion: { calories: 2, protein: 0.3, carbs: 0, fat: 0, fiber: 0, sodium: 5 },
  },
  {
    name: 'yogurt',
    aliases: ['yogurt', 'greek yogurt'],
    portionLabel: '1 cup',
    perPortion: { calories: 149, protein: 8.5, carbs: 11, fat: 8, fiber: 0, sodium: 113 },
  },
];

/** Alias phrase -> canonical food key, longest phrases first for greedy matching. */
export const ALIAS_INDEX: { phrase: string; food: FoodDefinition }[] = FOODS.flatMap((food) =>
  food.aliases.map((phrase) => ({ phrase: phrase.toLowerCase(), food })),
).sort((a, b) => b.phrase.length - a.phrase.length);

export function findFood(name: string): FoodDefinition | undefined {
  const key = name.toLowerCase();
  return FOODS.find((f) => f.name === key || f.aliases.includes(key));
}
