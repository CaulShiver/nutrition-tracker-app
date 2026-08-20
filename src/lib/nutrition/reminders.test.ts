import { describe, expect, it } from "vitest";
import { reminderCopy, shouldRemind } from "./reminders";

const NOW = new Date("2026-08-20T20:00:00.000Z");

describe("shouldRemind", () => {
  it("is false before the default 17:00 window when there is no log", () => {
    expect(
      shouldRemind({
        hasLogToday: false,
        hour: 16,
        reminderHoursWithoutLog: 5,
        now: NOW,
      }),
    ).toBe(false);
  });

  it("is true at 17:00 with the default 5-hour window and no log today", () => {
    expect(
      shouldRemind({
        hasLogToday: false,
        hour: 17,
        reminderHoursWithoutLog: 5,
        now: NOW,
      }),
    ).toBe(true);
  });

  it("is true after the window when there is no log today", () => {
    expect(
      shouldRemind({
        hasLogToday: false,
        hour: 21,
        reminderHoursWithoutLog: 5,
        now: NOW,
      }),
    ).toBe(true);
  });

  it("is false when today is logged and the last meal is recent", () => {
    expect(
      shouldRemind({
        hasLogToday: true,
        hour: 20,
        reminderHoursWithoutLog: 5,
        lastMealAt: "2026-08-20T18:00:00.000Z",
        now: NOW,
      }),
    ).toBe(false);
  });

  it("is true when the last meal is older than the reminder window", () => {
    expect(
      shouldRemind({
        hasLogToday: true,
        hour: 20,
        reminderHoursWithoutLog: 5,
        lastMealAt: "2026-08-20T14:00:00.000Z",
        now: NOW,
      }),
    ).toBe(true);
  });

  it("uses a custom reminderHoursWithoutLog threshold", () => {
    expect(
      shouldRemind({
        hasLogToday: false,
        hour: 14,
        reminderHoursWithoutLog: 3,
        now: NOW,
      }),
    ).toBe(false);
    expect(
      shouldRemind({
        hasLogToday: false,
        hour: 15,
        reminderHoursWithoutLog: 3,
        now: NOW,
      }),
    ).toBe(true);
  });

  it("is false with a log today and no lastMealAt even late in the day", () => {
    expect(
      shouldRemind({
        hasLogToday: true,
        hour: 22,
        reminderHoursWithoutLog: 5,
        now: NOW,
      }),
    ).toBe(false);
  });
});

describe("reminderCopy", () => {
  it("returns brief copy for both logged and unlogged days", () => {
    expect(reminderCopy(false)).toBe("No meals logged yet today.");
    expect(reminderCopy(true)).toBe("Add another meal when you eat again.");
  });
});
