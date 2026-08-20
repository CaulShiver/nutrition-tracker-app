import { describe, expect, it, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { NutritionStore } from '../src/store.js';

function appWithFreshStore() {
  return createApp(new NutritionStore());
}

describe('nutrition API', () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = appWithFreshStore();
  });

  it('reports health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('logs a meal from a voice transcript and returns a structured estimate', async () => {
    const res = await request(app)
      .post('/meals')
      .send({ transcript: 'two eggs and a bowl of oatmeal', contextTag: 'home-cooked', source: 'voice' });

    expect(res.status).toBe(201);
    expect(res.body.id).toBeTruthy();
    expect(res.body.totals.calories).toBeGreaterThan(0);
    expect(res.body.confidence).toBe(1);
    expect(res.body.items.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects a meal with a missing transcript', async () => {
    const res = await request(app).post('/meals').send({ contextTag: 'home-cooked' });
    expect(res.status).toBe(400);
  });

  it('rejects a meal with an invalid context tag', async () => {
    const res = await request(app)
      .post('/meals')
      .send({ transcript: 'egg', contextTag: 'space-station' });
    expect(res.status).toBe(400);
  });

  it('aggregates a daily summary across multiple meals', async () => {
    await request(app)
      .post('/meals')
      .send({ transcript: 'two eggs', contextTag: 'home-cooked', source: 'voice', date: '2026-01-01' });
    await request(app)
      .post('/meals')
      .send({ transcript: 'chicken breast and rice', contextTag: 'home-cooked', source: 'text', date: '2026-01-01' });

    const res = await request(app).get('/summary/daily').query({ date: '2026-01-01' });
    expect(res.status).toBe(200);
    expect(res.body.mealCount).toBe(2);
    expect(res.body.totals.calories).toBeGreaterThan(500);
    expect(res.body.totals.protein).toBeGreaterThan(50);
  });

  it('applies a correction that lowers future estimates for that food + context', async () => {
    const first = await request(app)
      .post('/meals')
      .send({ transcript: 'egg', contextTag: 'restaurant', source: 'voice', date: '2026-02-02' });
    const firstCalories = first.body.totals.calories;

    const correction = await request(app).post('/corrections').send({
      food: 'egg',
      contextTag: 'restaurant',
      estimatedCalories: firstCalories,
      actualCalories: firstCalories * 0.5,
    });
    expect(correction.status).toBe(200);
    expect(correction.body.multiplier).toBeLessThan(1);

    const second = await request(app)
      .post('/meals')
      .send({ transcript: 'egg', contextTag: 'restaurant', source: 'voice', date: '2026-02-02' });
    expect(second.body.totals.calories).toBeLessThan(firstCalories);
  });
});
