import express, { type Express, type Request, type Response } from 'express';
import { NutritionStore } from './store.js';
import type { ContextTag, MealSource } from './types.js';

const CONTEXT_TAGS: ContextTag[] = ['home-cooked', 'restaurant', 'packaged', 'mixed'];
const SOURCES: MealSource[] = ['voice', 'text', 'photo'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isContextTag(value: unknown): value is ContextTag {
  return typeof value === 'string' && (CONTEXT_TAGS as string[]).includes(value);
}

function isSource(value: unknown): value is MealSource {
  return typeof value === 'string' && (SOURCES as string[]).includes(value);
}

/**
 * Build the Express application. A fresh NutritionStore can be injected for
 * isolated tests; otherwise a process-lifetime in-memory store is used.
 */
export function createApp(store: NutritionStore = new NutritionStore()): Express {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'nutrition-tracking-api' });
  });

  // Log a meal from a (simulated) voice transcript or text/photo fallback.
  app.post('/meals', (req: Request, res: Response) => {
    const { transcript, contextTag, source, date } = req.body ?? {};

    if (typeof transcript !== 'string' || transcript.trim().length === 0) {
      return res.status(400).json({ error: 'transcript is required and must be a non-empty string' });
    }
    if (!isContextTag(contextTag)) {
      return res.status(400).json({ error: `contextTag must be one of: ${CONTEXT_TAGS.join(', ')}` });
    }
    const resolvedSource: MealSource = isSource(source) ? source : 'voice';
    if (date !== undefined && (typeof date !== 'string' || !DATE_RE.test(date))) {
      return res.status(400).json({ error: 'date must be an ISO date string (YYYY-MM-DD)' });
    }

    const meal = store.logMeal({ transcript, contextTag, source: resolvedSource, date });
    return res.status(201).json(meal);
  });

  app.get('/meals', (req: Request, res: Response) => {
    const date = typeof req.query.date === 'string' ? req.query.date : undefined;
    if (date !== undefined && !DATE_RE.test(date)) {
      return res.status(400).json({ error: 'date must be an ISO date string (YYYY-MM-DD)' });
    }
    return res.json({ meals: store.listMeals(date) });
  });

  app.get('/summary/daily', (req: Request, res: Response) => {
    const date = typeof req.query.date === 'string' ? req.query.date : undefined;
    if (date !== undefined && !DATE_RE.test(date)) {
      return res.status(400).json({ error: 'date must be an ISO date string (YYYY-MM-DD)' });
    }
    return res.json(store.dailySummary(date));
  });

  // Correction loop: user reports the true calories to refine future estimates.
  app.post('/corrections', (req: Request, res: Response) => {
    const { food, contextTag, actualCalories, estimatedCalories } = req.body ?? {};
    if (typeof food !== 'string' || food.trim().length === 0) {
      return res.status(400).json({ error: 'food is required and must be a non-empty string' });
    }
    if (!isContextTag(contextTag)) {
      return res.status(400).json({ error: `contextTag must be one of: ${CONTEXT_TAGS.join(', ')}` });
    }
    if (typeof actualCalories !== 'number' || actualCalories < 0) {
      return res.status(400).json({ error: 'actualCalories must be a non-negative number' });
    }
    if (typeof estimatedCalories !== 'number' || estimatedCalories <= 0) {
      return res.status(400).json({ error: 'estimatedCalories must be a number greater than 0' });
    }

    const multiplier = store.applyCorrection({ food, contextTag, actualCalories, estimatedCalories });
    return res.json({ food, contextTag, multiplier });
  });

  return app;
}
