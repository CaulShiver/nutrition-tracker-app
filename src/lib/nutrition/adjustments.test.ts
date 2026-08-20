import { describe, expect, it } from "vitest";
import { formatAdjustment, goalAdjustments } from "./adjustments";
import type { UserGoals } from "./schema";
import type { DaySummary, WeekSummary } from "./summaries";

const GOALS: UserGoals = {
  calories: 2200,
  proteinG: 135,
  carbsG: 220,
  fatG: 70,
  fiberG: 30,
};

function emptyTotals(): DaySummary["totals"] {
  return {
    calories: 0,
    proteinG: 0,
    carbsG: 0,
    fatG: 0,
    fiberG: 0,
    sodiumMg: 0,
    caloriesLow: 0,
    caloriesHigh: 0,
    proteinLow: 0,
    proteinHigh: 0,
  };
}

function day(input: {
  date: string;
  hasLog?: boolean;
  caloriesRatio?: number;
  proteinRatio?: number;
  restaurantMeals?: number;
}): DaySummary {
  const hasLog = input.hasLog ?? true;
  return {
    date: input.date,
    mealCount: hasLog ? 2 : 0,
    totals: emptyTotals(),
    vsGoals: {
      calories: 0,
      proteinG: 0,
      caloriesRatio: input.caloriesRatio ?? 1,
      proteinRatio: input.proteinRatio ?? 1,
    },
    contextCounts: {
      home_cooked: hasLog ? 2 : 0,
      restaurant: input.restaurantMeals ?? 0,
      packaged: 0,
      mixed: 0,
    },
    hasLog,
    reminderDue: false,
  };
}

function weekFromDays(days: DaySummary[]): WeekSummary {
  return {
    from: days[0]?.date ?? "2026-08-17",
    to: days[days.length - 1]?.date ?? "2026-08-23",
    days,
    totals: emptyTotals(),
    loggingStreak: 0,
    missedDays: days.filter((entry) => !entry.hasLog).map((entry) => entry.date),
    restaurantHeavyDays: days
      .filter((entry) => entry.contextCounts.restaurant >= 2)
      .map((entry) => entry.date),
    proteinShortDays: days
      .filter((entry) => entry.hasLog && entry.vsGoals.proteinRatio < 0.8)
      .map((entry) => entry.date),
  };
}

const ON_TRACK_DAYS = [
  day({ date: "2026-08-17" }),
  day({ date: "2026-08-18" }),
  day({ date: "2026-08-19" }),
  day({ date: "2026-08-20" }),
  day({ date: "2026-08-21" }),
  day({ date: "2026-08-22" }),
  day({ date: "2026-08-23" }),
];

describe("goalAdjustments", () => {
  it("returns on_track when no other flags fire", () => {
    const flags = goalAdjustments(weekFromDays(ON_TRACK_DAYS), GOALS);
    expect(flags).toEqual([
      {
        code: "on_track",
        severity: "info",
        message: "On track vs goals this week",
      },
    ]);
  });

  it("flags a protein short streak as watch at 2 days and act at 3+", () => {
    const watchWeek = weekFromDays([
      day({ date: "2026-08-17", proteinRatio: 0.7 }),
      day({ date: "2026-08-18", proteinRatio: 0.6 }),
      day({ date: "2026-08-19" }),
      day({ date: "2026-08-20" }),
      day({ date: "2026-08-21" }),
      day({ date: "2026-08-22" }),
      day({ date: "2026-08-23" }),
    ]);
    const watch = goalAdjustments(watchWeek, GOALS);
    expect(watch.map((flag) => flag.code)).toEqual(["protein_short_streak"]);
    expect(watch[0]?.severity).toBe("watch");

    const actWeek = weekFromDays([
      day({ date: "2026-08-17", proteinRatio: 0.5 }),
      day({ date: "2026-08-18", proteinRatio: 0.6 }),
      day({ date: "2026-08-19", proteinRatio: 0.7 }),
      day({ date: "2026-08-20" }),
      day({ date: "2026-08-21" }),
      day({ date: "2026-08-22" }),
      day({ date: "2026-08-23" }),
    ]);
    const act = goalAdjustments(actWeek, GOALS);
    expect(act[0]?.code).toBe("protein_short_streak");
    expect(act[0]?.severity).toBe("act");
    expect(act[0]?.message).toContain("3");
  });

  it("flags restaurant-heavy days", () => {
    const infoWeek = weekFromDays([
      day({ date: "2026-08-17", restaurantMeals: 2 }),
      day({ date: "2026-08-18" }),
      day({ date: "2026-08-19" }),
      day({ date: "2026-08-20" }),
      day({ date: "2026-08-21" }),
      day({ date: "2026-08-22" }),
      day({ date: "2026-08-23" }),
    ]);
    const info = goalAdjustments(infoWeek, GOALS);
    expect(info.map((flag) => flag.code)).toEqual(["restaurant_heavy"]);
    expect(info[0]?.severity).toBe("info");

    const watchWeek = weekFromDays([
      day({ date: "2026-08-17", restaurantMeals: 2 }),
      day({ date: "2026-08-18", restaurantMeals: 3 }),
      day({ date: "2026-08-19" }),
      day({ date: "2026-08-20" }),
      day({ date: "2026-08-21" }),
      day({ date: "2026-08-22" }),
      day({ date: "2026-08-23" }),
    ]);
    const watch = goalAdjustments(watchWeek, GOALS);
    expect(watch[0]?.code).toBe("restaurant_heavy");
    expect(watch[0]?.severity).toBe("watch");
  });

  it("flags logging gaps when two or more days are missed", () => {
    const flags = goalAdjustments(
      weekFromDays([
        day({ date: "2026-08-17" }),
        day({ date: "2026-08-18", hasLog: false }),
        day({ date: "2026-08-19", hasLog: false }),
        day({ date: "2026-08-20" }),
        day({ date: "2026-08-21" }),
        day({ date: "2026-08-22" }),
        day({ date: "2026-08-23" }),
      ]),
      GOALS,
    );
    expect(flags.map((flag) => flag.code)).toEqual(["logging_gaps"]);
    expect(flags[0]?.severity).toBe("watch");
  });

  it("flags calorie_over only for the last logged day", () => {
    const flags = goalAdjustments(
      weekFromDays([
        day({ date: "2026-08-17", caloriesRatio: 1.4 }),
        day({ date: "2026-08-18" }),
        day({ date: "2026-08-19" }),
        day({ date: "2026-08-20" }),
        day({ date: "2026-08-21" }),
        day({ date: "2026-08-22" }),
        day({ date: "2026-08-23", caloriesRatio: 1.2 }),
      ]),
      GOALS,
    );
    expect(flags.map((flag) => flag.code)).toEqual(["calorie_over"]);
    expect(flags[0]?.severity).toBe("info");
    expect(flags[0]?.message).toContain("2200");
  });

  it("does not flag calorie_over when only an earlier day is high", () => {
    const flags = goalAdjustments(
      weekFromDays([
        day({ date: "2026-08-17", caloriesRatio: 1.4 }),
        day({ date: "2026-08-18" }),
        day({ date: "2026-08-19" }),
        day({ date: "2026-08-20" }),
        day({ date: "2026-08-21" }),
        day({ date: "2026-08-22" }),
        day({ date: "2026-08-23", caloriesRatio: 1.05 }),
      ]),
      GOALS,
    );
    expect(flags.map((flag) => flag.code)).toEqual(["on_track"]);
  });

  it("can stack multiple flags and skips on_track", () => {
    const flags = goalAdjustments(
      weekFromDays([
        day({ date: "2026-08-17", proteinRatio: 0.5, restaurantMeals: 2 }),
        day({ date: "2026-08-18", proteinRatio: 0.6 }),
        day({ date: "2026-08-19", hasLog: false }),
        day({ date: "2026-08-20", hasLog: false }),
        day({ date: "2026-08-20" }),
        day({ date: "2026-08-21" }),
        day({ date: "2026-08-22" }),
        day({ date: "2026-08-23", caloriesRatio: 1.18 }),
      ]),
      GOALS,
    );
    expect(flags.map((flag) => flag.code)).toEqual([
      "protein_short_streak",
      "restaurant_heavy",
      "logging_gaps",
      "calorie_over",
    ]);
    expect(flags.some((flag) => flag.code === "on_track")).toBe(false);
  });
});

describe("formatAdjustment", () => {
  it("covers every adjustment code", () => {
    const context = {
      proteinShortDays: 2,
      restaurantHeavyDays: 1,
      missedDays: 3,
      caloriesRatio: 1.2,
      calorieGoal: 2200,
    };
    const formatted = [
      formatAdjustment("protein_short_streak", context, "watch"),
      formatAdjustment("restaurant_heavy", context, "info"),
      formatAdjustment("logging_gaps", context, "watch"),
      formatAdjustment("calorie_over", context, "info"),
      formatAdjustment("on_track", context, "info"),
    ];
    expect(formatted.map((flag) => flag.code)).toEqual([
      "protein_short_streak",
      "restaurant_heavy",
      "logging_gaps",
      "calorie_over",
      "on_track",
    ]);
    expect(formatted.every((flag) => flag.message.length > 0)).toBe(true);
  });
});
