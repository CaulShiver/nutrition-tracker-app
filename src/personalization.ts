import type { ContextTag, CorrectionInput } from './types.js';

/**
 * Tracks per-(food, context) multipliers learned from user corrections.
 *
 * Corrections nudge the multiplier toward the observed actual/estimated ratio
 * with a learning rate, so estimates converge over time without a single
 * correction fully overriding the rule-based baseline (PRD: dual estimation).
 */
export class PersonalizationStore {
  private readonly weights = new Map<string, number>();
  private readonly learningRate: number;

  constructor(learningRate = 0.5) {
    this.learningRate = learningRate;
  }

  private key(food: string, contextTag: ContextTag): string {
    return `${food}::${contextTag}`;
  }

  getMultiplier(food: string, contextTag: ContextTag): number {
    return this.weights.get(this.key(food, contextTag)) ?? 1;
  }

  applyCorrection(correction: CorrectionInput): number {
    const { food, contextTag, actualCalories, estimatedCalories } = correction;
    if (estimatedCalories <= 0) {
      throw new Error('estimatedCalories must be greater than 0');
    }
    const observedRatio = actualCalories / estimatedCalories;
    const current = this.getMultiplier(food, contextTag);
    const updated = current + this.learningRate * (observedRatio - current);
    this.weights.set(this.key(food, contextTag), updated);
    return updated;
  }

  reset(): void {
    this.weights.clear();
  }
}
