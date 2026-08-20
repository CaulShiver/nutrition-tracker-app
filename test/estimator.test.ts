import { describe, expect, it } from 'vitest';
import { estimateMeal } from '../src/estimator.js';
import { PersonalizationStore } from '../src/personalization.js';

describe('estimateMeal', () => {
  it('estimates a known meal within an acceptable deviation band', () => {
    // Ground truth: 2 eggs (~144) + 1 cup oatmeal (~158) ≈ 302 kcal home-cooked.
    const { totals, confidence } = estimateMeal('two eggs and oatmeal', 'home-cooked');
    expect(totals.calories).toBeGreaterThan(280);
    expect(totals.calories).toBeLessThan(320);
    expect(confidence).toBe(1);
  });

  it('applies context multipliers so restaurant food estimates higher than home-cooked', () => {
    const home = estimateMeal('chicken breast and rice', 'home-cooked');
    const restaurant = estimateMeal('chicken breast and rice', 'restaurant');
    expect(restaurant.totals.calories).toBeGreaterThan(home.totals.calories);
    expect(restaurant.totals.fat).toBeGreaterThan(home.totals.fat);
  });

  it('lowers confidence when some items are unrecognized', () => {
    const { confidence } = estimateMeal('egg and dragonfruit', 'home-cooked');
    expect(confidence).toBeGreaterThan(0);
    expect(confidence).toBeLessThan(1);
  });

  it('applies learned personalization multipliers to future estimates', () => {
    const personalization = new PersonalizationStore();
    const before = estimateMeal('egg', 'home-cooked', personalization);

    // User reports the egg was really ~two-thirds of the estimate.
    personalization.applyCorrection({
      food: 'egg',
      contextTag: 'home-cooked',
      estimatedCalories: before.totals.calories,
      actualCalories: before.totals.calories * 0.6,
    });

    const after = estimateMeal('egg', 'home-cooked', personalization);
    expect(after.totals.calories).toBeLessThan(before.totals.calories);
  });
});
