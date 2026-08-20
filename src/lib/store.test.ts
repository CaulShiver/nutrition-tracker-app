import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  disableFilePersistForTests,
  enableFilePersistForTests,
} from "./db/persist";
import { ingestMeal } from "./nutrition/pipeline";
import { containsForbiddenReportKeys, toCoachReport } from "./nutrition/reports";
import { getStore, persistStore, resetStore, unloadStore } from "./store";
import {
  DEMO_CLIENT,
  DEMO_CLIENT_B,
  DEMO_COACH,
  getUser,
  listClients,
  listUsers,
  resetUsers,
  unloadUsers,
  updateUser,
  updateUserGoals,
} from "./users";

describe("nutrition store persistence", () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "nourish-store-"));
    enableFilePersistForTests({
      storePath: path.join(dir, "nutrition-store.json"),
      usersPath: path.join(dir, "users.json"),
    });
    resetStore();
    resetUsers();
  });

  afterEach(() => {
    resetUsers();
    unloadStore();
    unloadUsers();
    disableFilePersistForTests();
    rmSync(dir, { recursive: true, force: true });
  });

  it("round-trips a meal through the JSON file store", () => {
    const stored = ingestMeal(getStore(), {
      userId: DEMO_CLIENT.id,
      clientRequestId: "persist-eggs-1",
      source: "text",
      contextTag: "home_cooked",
      transcript: "two scrambled eggs and a slice of whole wheat toast",
      loggedAt: "2026-08-20T08:00:00.000Z",
    });
    persistStore();
    const mealId = stored.meal?.id;
    expect(mealId).toBeDefined();

    unloadStore();
    const reloaded = getStore();
    expect(reloaded.meals).toHaveLength(1);
    expect(reloaded.meals[0]?.id).toBe(mealId);
    expect(reloaded.meals[0]?.clientRequestId).toBe("persist-eggs-1");
    expect(reloaded.meals[0]?.items[0]?.name).toBe("egg");
  });

  it("coach report from seeded-like data omits transcript and photoRef keys", () => {
    ingestMeal(getStore(), {
      userId: DEMO_CLIENT.id,
      clientRequestId: "seed-like-chipotle-lunch",
      source: "photo",
      contextTag: "restaurant",
      transcript: "chicken bowl from Chipotle with rice, beans, salsa, cheese",
      photoRef: "photo:demo-1",
      loggedAt: "2026-08-17T12:00:00.000Z",
    });
    ingestMeal(getStore(), {
      userId: DEMO_CLIENT.id,
      clientRequestId: "seed-like-chipotle-dinner",
      source: "voice",
      contextTag: "restaurant",
      transcript: "chicken bowl from Chipotle with rice, beans, salsa, cheese",
      loggedAt: "2026-08-17T19:00:00.000Z",
    });

    const report = toCoachReport(getStore().meals, {
      userId: DEMO_CLIENT.id,
      from: "2026-08-17",
      to: "2026-08-17",
    });
    const serialized = JSON.stringify(report);
    expect(containsForbiddenReportKeys(report)).toEqual([]);
    expect(serialized).not.toContain('"transcript"');
    expect(serialized).not.toContain('"photoRef"');
    expect(report.meals).toHaveLength(2);
    expect(report.restaurantMealCount).toBe(2);
  });

  it("lists three demo profiles and persists goal updates", () => {
    expect(listUsers().map((user) => user.id).sort()).toEqual(
      [DEMO_CLIENT.id, DEMO_CLIENT_B.id, DEMO_COACH.id].sort(),
    );
    expect(listClients()).toHaveLength(2);
    expect(getUser(DEMO_CLIENT.id)?.coachId).toBe(DEMO_COACH.id);
    expect(getUser(DEMO_CLIENT_B.id)?.coachId).toBe(DEMO_COACH.id);
    expect(getUser(DEMO_CLIENT_B.id)?.goals).toMatchObject({
      calories: 1800,
      proteinG: 110,
    });

    updateUserGoals(DEMO_CLIENT.id, { calories: 2100, proteinG: 140 });
    updateUser(DEMO_CLIENT.id, { reminderHoursWithoutLog: 8 });
    unloadUsers();

    expect(getUser(DEMO_CLIENT.id)?.goals.calories).toBe(2100);
    expect(getUser(DEMO_CLIENT.id)?.goals.proteinG).toBe(140);
    expect(getUser(DEMO_CLIENT.id)?.reminderHoursWithoutLog).toBe(8);
  });
});
