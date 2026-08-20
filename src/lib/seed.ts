import { utcDaysAgo } from "./dates";
import { ingestMeal, type NutritionStore } from "./nutrition/pipeline";
import type { ContextTag, IngestMealInput, MealSource } from "./nutrition/schema";
import { DEMO_CLIENT_B_ID, DEMO_CLIENT_ID } from "./users";

interface SeedMeal {
  userId: string;
  clientRequestId: string;
  source: MealSource;
  contextTag: ContextTag;
  transcript: string;
  photoRef?: string;
  daysAgo: number;
  hour: number;
  minute?: number;
}

function timestamp(daysAgo: number, hour: number, minute = 0): string {
  const day = utcDaysAgo(daysAgo);
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return `${day}T${hh}:${mm}:00.000Z`;
}

const SEED_MEALS: SeedMeal[] = [
  {
    userId: DEMO_CLIENT_ID,
    clientRequestId: "seed-alex-d6-breakfast",
    source: "text",
    contextTag: "home_cooked",
    transcript: "two scrambled eggs and a slice of whole wheat toast",
    daysAgo: 6,
    hour: 8,
  },
  {
    userId: DEMO_CLIENT_ID,
    clientRequestId: "seed-alex-d6-lunch",
    source: "text",
    contextTag: "home_cooked",
    transcript: "grilled chicken, quinoa, chickpeas, cucumber, feta",
    daysAgo: 6,
    hour: 13,
  },
  {
    userId: DEMO_CLIENT_ID,
    clientRequestId: "seed-alex-d5-yogurt",
    source: "text",
    contextTag: "packaged",
    transcript: "one cup greek yogurt with blueberries",
    daysAgo: 5,
    hour: 8,
    minute: 30,
  },
  {
    userId: DEMO_CLIENT_ID,
    clientRequestId: "seed-alex-d5-shake",
    source: "shortcut",
    contextTag: "packaged",
    transcript: "one scoop whey protein shake with water",
    daysAgo: 5,
    hour: 16,
  },
  // Day 4 intentionally empty (missed-style logging gap).
  {
    userId: DEMO_CLIENT_ID,
    clientRequestId: "seed-alex-d3-chipotle-lunch",
    source: "photo",
    contextTag: "restaurant",
    transcript: "chicken bowl from Chipotle with rice, beans, salsa, cheese",
    photoRef: "photo:demo-1",
    daysAgo: 3,
    hour: 12,
    minute: 15,
  },
  {
    userId: DEMO_CLIENT_ID,
    clientRequestId: "seed-alex-d3-chipotle-dinner",
    source: "voice",
    contextTag: "restaurant",
    transcript: "chicken bowl from Chipotle with rice, beans, salsa, cheese",
    daysAgo: 3,
    hour: 19,
  },
  {
    userId: DEMO_CLIENT_ID,
    clientRequestId: "seed-alex-d2-oats",
    source: "text",
    contextTag: "home_cooked",
    transcript: "one cup oatmeal",
    daysAgo: 2,
    hour: 7,
    minute: 45,
  },
  {
    userId: DEMO_CLIENT_ID,
    clientRequestId: "seed-alex-d2-chicken",
    source: "text",
    contextTag: "home_cooked",
    transcript: "chicken cooked in olive oil",
    daysAgo: 2,
    hour: 18,
    minute: 30,
  },
  {
    userId: DEMO_CLIENT_ID,
    clientRequestId: "seed-alex-d1-cottage",
    source: "text",
    contextTag: "packaged",
    transcript: "one cup cottage cheese",
    daysAgo: 1,
    hour: 9,
  },
  {
    userId: DEMO_CLIENT_ID,
    clientRequestId: "seed-alex-d1-dinner",
    source: "voice",
    contextTag: "home_cooked",
    transcript: "grilled chicken, quinoa, chickpeas",
    daysAgo: 1,
    hour: 19,
    minute: 10,
  },
  {
    userId: DEMO_CLIENT_ID,
    clientRequestId: "seed-alex-today-eggs",
    source: "text",
    contextTag: "home_cooked",
    transcript: "two scrambled eggs and a slice of whole wheat toast",
    daysAgo: 0,
    hour: 8,
  },
  {
    userId: DEMO_CLIENT_ID,
    clientRequestId: "seed-alex-today-shake",
    source: "shortcut",
    contextTag: "packaged",
    transcript: "one scoop whey protein shake with water",
    daysAgo: 0,
    hour: 15,
  },
  {
    userId: DEMO_CLIENT_B_ID,
    clientRequestId: "seed-jordan-d6-chips",
    source: "text",
    contextTag: "packaged",
    transcript: "a small bag of chips",
    daysAgo: 6,
    hour: 15,
  },
  {
    userId: DEMO_CLIENT_B_ID,
    clientRequestId: "seed-jordan-d5-yogurt",
    source: "text",
    contextTag: "packaged",
    transcript: "one cup greek yogurt with blueberries",
    daysAgo: 5,
    hour: 8,
  },
  {
    userId: DEMO_CLIENT_B_ID,
    clientRequestId: "seed-jordan-d3-hotdog",
    source: "text",
    contextTag: "packaged",
    transcript: "gas station hot dog and a small bag of chips",
    daysAgo: 3,
    hour: 13,
  },
  {
    userId: DEMO_CLIENT_B_ID,
    clientRequestId: "seed-jordan-d1-shake",
    source: "shortcut",
    contextTag: "packaged",
    transcript: "one scoop whey protein shake with water",
    daysAgo: 1,
    hour: 17,
  },
  {
    userId: DEMO_CLIENT_B_ID,
    clientRequestId: "seed-jordan-today-chips",
    source: "text",
    contextTag: "packaged",
    transcript: "a small bag of chips",
    daysAgo: 0,
    hour: 16,
  },
];

function toIngestInput(meal: SeedMeal): IngestMealInput {
  return {
    userId: meal.userId,
    clientRequestId: meal.clientRequestId,
    source: meal.source,
    contextTag: meal.contextTag,
    transcript: meal.transcript,
    photoRef: meal.photoRef,
    loggedAt: timestamp(meal.daysAgo, meal.hour, meal.minute),
  };
}

export function seedDemoMeals(store: NutritionStore): void {
  for (const meal of SEED_MEALS) {
    ingestMeal(store, toIngestInput(meal));
  }
}
