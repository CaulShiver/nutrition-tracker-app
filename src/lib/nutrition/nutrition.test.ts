import { describe, expect, it } from "vitest";
import { contextModifier } from "./estimate";
import { ingestMeal, correctMeal, createStore } from "./pipeline";
import { parseTranscript } from "./parse";
import { containsForbiddenReportKeys, toCoachReport } from "./reports";
import type { ContextTag, NutrientValues } from "./schema";
import { summarizeWeek } from "./summaries";
import { DEMO_CLIENT } from "../users";

const LABELED: Array<{
  id: string;
  transcript: string;
  context: ContextTag;
  truth: NutrientValues;
}> = [
  {
    id: "breakfast-eggs-toast",
    transcript: "two scrambled eggs and a slice of whole wheat toast",
    context: "home_cooked",
    truth: {
      calories: 280,
      proteinG: 16,
      carbsG: 16,
      fatG: 16,
      fiberG: 2,
      sodiumMg: 380,
    },
  },
  {
    id: "greek-yogurt-berries",
    transcript: "one cup greek yogurt with blueberries",
    context: "packaged",
    truth: {
      calories: 200,
      proteinG: 20,
      carbsG: 22,
      fatG: 3,
      fiberG: 3,
      sodiumMg: 75,
    },
  },
  {
    id: "chicken-quinoa-bowl",
    transcript: "grilled chicken, quinoa, chickpeas, cucumber, feta",
    context: "home_cooked",
    truth: {
      calories: 620,
      proteinG: 48,
      carbsG: 55,
      fatG: 22,
      fiberG: 11,
      sodiumMg: 720,
    },
  },
  {
    id: "protein-shake",
    transcript: "one scoop whey protein shake with water",
    context: "packaged",
    truth: {
      calories: 130,
      proteinG: 24,
      carbsG: 3,
      fatG: 2,
      fiberG: 0,
      sodiumMg: 150,
    },
  },
  {
    id: "chipotle-chicken-bowl",
    transcript:
      "chicken bowl from Chipotle with rice, beans, salsa, cheese",
    context: "restaurant",
    truth: {
      calories: 780,
      proteinG: 45,
      carbsG: 70,
      fatG: 30,
      fiberG: 14,
      sodiumMg: 1600,
    },
  },
  {
    id: "hot-dog-chips",
    transcript: "gas station hot dog and a small bag of chips",
    context: "packaged",
    truth: {
      calories: 520,
      proteinG: 14,
      carbsG: 42,
      fatG: 32,
      fiberG: 3,
      sodiumMg: 1100,
    },
  },
  {
    id: "olive-oil-chicken",
    transcript: "chicken cooked in olive oil",
    context: "home_cooked",
    truth: {
      calories: 420,
      proteinG: 42,
      carbsG: 0,
      fatG: 28,
      fiberG: 0,
      sodiumMg: 320,
    },
  },
];

function relativeError(estimate: number, truth: number): number {
  if (truth === 0) {
    return estimate === 0 ? 0 : 1;
  }
  return Math.abs(estimate - truth) / truth;
}

describe("labeled meal estimation bands", () => {
  it.each(LABELED)("$id stays inside the context band", (fixture) => {
    const store = createStore();
    const result = ingestMeal(store, {
      userId: DEMO_CLIENT.id,
      clientRequestId: fixture.id,
      source: "text",
      contextTag: fixture.context,
      transcript: fixture.transcript,
      loggedAt: "2026-08-20T12:00:00.000Z",
    });

    expect(result.meal).toBeDefined();
    const totals = result.meal!.totals;
    const band = contextModifier(fixture.context);
    expect(relativeError(totals.calories, fixture.truth.calories)).toBeLessThanOrEqual(
      band.relativeError + 1e-9,
    );
    expect(relativeError(totals.proteinG, fixture.truth.proteinG)).toBeLessThanOrEqual(
      band.proteinError + 1e-9,
    );
  });
});

describe("unknown foods", () => {
  it("returns a low-confidence range for mystery pastry", () => {
    const store = createStore();
    const result = ingestMeal(store, {
      userId: DEMO_CLIENT.id,
      clientRequestId: "unknown-street-snack",
      source: "voice",
      contextTag: "restaurant",
      transcript: "a mystery pastry from the train station",
    });
    const item = result.meal?.items[0];
    expect(item?.unknown).toBe(true);
    expect(item?.confidence).toBeLessThanOrEqual(0.35);
    expect(item?.catalogId).toBeUndefined();
    expect(item?.nutrients.caloriesHigh).toBeGreaterThan(item!.nutrients.calories);
    expect(item?.nutrients.caloriesLow).toBeLessThan(item!.nutrients.calories);
  });
});

describe("voice commands", () => {
  it("parses add, edit, and delete intents", () => {
    expect(parseTranscript("add two eggs").command).toBe("add");
    expect(parseTranscript("delete last meal").command).toBe("delete");
    expect(parseTranscript("edit eggs to three eggs").command).toBe("edit");
  });

  it("adds, edits, and deletes through the ingest pipeline", () => {
    const store = createStore();
    ingestMeal(store, {
      userId: DEMO_CLIENT.id,
      clientRequestId: "cmd-1",
      source: "voice",
      contextTag: "home_cooked",
      transcript: "two scrambled eggs",
    });
    ingestMeal(store, {
      userId: DEMO_CLIENT.id,
      clientRequestId: "cmd-2",
      source: "voice",
      contextTag: "home_cooked",
      transcript: "edit eggs to three scrambled eggs",
    });
    const edited = store.meals[0];
    expect(edited.items[0]?.quantity).toBe(3);
    ingestMeal(store, {
      userId: DEMO_CLIENT.id,
      clientRequestId: "cmd-3",
      source: "voice",
      contextTag: "home_cooked",
      transcript: "delete last meal",
    });
    expect(store.meals[0]?.deletedAt).toBeDefined();
  });
});

describe("personalization", () => {
  it("moves the next egg estimate toward the corrected portion", () => {
    const store = createStore();
    const first = ingestMeal(store, {
      userId: DEMO_CLIENT.id,
      clientRequestId: "egg-1",
      source: "text",
      contextTag: "home_cooked",
      transcript: "two scrambled eggs",
    });
    correctMeal(store, first.meal!.id, {
      itemIndex: 0,
      quantity: 3,
      nutrients: { proteinG: 18 },
    });
    const second = ingestMeal(store, {
      userId: DEMO_CLIENT.id,
      clientRequestId: "egg-2",
      source: "text",
      contextTag: "home_cooked",
      transcript: "scrambled eggs",
    });
    expect(second.meal?.items[0]?.quantity).toBe(3);
    expect(second.meal?.items[0]?.nutrients.proteinG).toBeGreaterThan(16);
    expect(second.meal?.items[0]?.nutrients.proteinG).toBeCloseTo(18, 0);
  });
});

describe("idempotent sync", () => {
  it("does not duplicate the same clientRequestId", () => {
    const store = createStore();
    const payload = {
      userId: DEMO_CLIENT.id,
      clientRequestId: "offline-1",
      source: "shortcut" as const,
      contextTag: "packaged" as const,
      transcript: "one scoop whey protein shake with water",
    };
    const first = ingestMeal(store, payload);
    const second = ingestMeal(store, payload);
    expect(first.duplicate).toBe(false);
    expect(second.duplicate).toBe(true);
    expect(store.meals).toHaveLength(1);
  });
});

describe("coach report privacy", () => {
  it("omits transcript, photo, and audio fields", () => {
    const store = createStore();
    ingestMeal(store, {
      userId: DEMO_CLIENT.id,
      clientRequestId: "private-1",
      source: "photo",
      contextTag: "home_cooked",
      transcript: "two scrambled eggs",
      photoRef: "client://photos/egg.jpg",
    });
    const report = toCoachReport(store.meals, {
      userId: DEMO_CLIENT.id,
      from: "2026-08-01",
      to: "2026-08-31",
    });
    expect(containsForbiddenReportKeys(report)).toEqual([]);
    expect(JSON.stringify(report)).not.toContain("two scrambled eggs");
    expect(JSON.stringify(report)).not.toContain("client://photos/egg.jpg");
    expect(report.meals[0]?.items[0]?.name).toBe("egg");
  });
});

describe("weekly adherence flags", () => {
  it("flags missed days, restaurant-heavy days, and protein shortfalls", () => {
    const store = createStore();
    ingestMeal(store, {
      userId: DEMO_CLIENT.id,
      clientRequestId: "w1",
      source: "text",
      contextTag: "restaurant",
      transcript: "chicken bowl from Chipotle with rice, beans, salsa, cheese",
      loggedAt: "2026-08-17T12:00:00.000Z",
    });
    ingestMeal(store, {
      userId: DEMO_CLIENT.id,
      clientRequestId: "w2",
      source: "text",
      contextTag: "restaurant",
      transcript: "chicken bowl from Chipotle with rice, beans, salsa, cheese",
      loggedAt: "2026-08-17T19:00:00.000Z",
    });
    const week = summarizeWeek(store.meals, "2026-08-17", DEMO_CLIENT.goals);
    expect(week.restaurantHeavyDays).toContain("2026-08-17");
    expect(week.missedDays.length).toBeGreaterThan(0);
    expect(week.proteinShortDays).toContain("2026-08-17");
  });
});
