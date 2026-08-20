import { assertNever, type UserGoals } from "./schema";
import type { DaySummary, WeekSummary } from "./summaries";

export const ADJUSTMENT_CODES = [
  "protein_short_streak",
  "restaurant_heavy",
  "logging_gaps",
  "calorie_over",
  "on_track",
] as const;

export type AdjustmentCode = (typeof ADJUSTMENT_CODES)[number];
export type AdjustmentSeverity = "info" | "watch" | "act";

export interface GoalAdjustment {
  code: AdjustmentCode;
  message: string;
  severity: AdjustmentSeverity;
}

interface AdjustmentContext {
  proteinShortDays: number;
  restaurantHeavyDays: number;
  missedDays: number;
  caloriesRatio: number;
  calorieGoal: number;
}

export function goalAdjustments(
  week: WeekSummary,
  goals: UserGoals,
): GoalAdjustment[] {
  const lastLogged = lastLoggedDay(week);
  const context: AdjustmentContext = {
    proteinShortDays: week.proteinShortDays.length,
    restaurantHeavyDays: week.restaurantHeavyDays.length,
    missedDays: week.missedDays.length,
    caloriesRatio: lastLogged?.vsGoals.caloriesRatio ?? 0,
    calorieGoal: goals.calories,
  };

  const flags: GoalAdjustment[] = [];

  if (context.proteinShortDays >= 2) {
    flags.push(
      formatAdjustment(
        "protein_short_streak",
        context,
        context.proteinShortDays >= 3 ? "act" : "watch",
      ),
    );
  }

  if (context.restaurantHeavyDays > 0) {
    flags.push(
      formatAdjustment(
        "restaurant_heavy",
        context,
        context.restaurantHeavyDays >= 2 ? "watch" : "info",
      ),
    );
  }

  if (context.missedDays >= 2) {
    flags.push(formatAdjustment("logging_gaps", context, "watch"));
  }

  if (lastLogged && lastLogged.vsGoals.caloriesRatio > 1.15) {
    flags.push(formatAdjustment("calorie_over", context, "info"));
  }

  if (flags.length === 0) {
    flags.push(formatAdjustment("on_track", context, "info"));
  }

  return flags;
}

export function formatAdjustment(
  code: AdjustmentCode,
  context: AdjustmentContext,
  severity: AdjustmentSeverity,
): GoalAdjustment {
  switch (code) {
    case "protein_short_streak":
      return {
        code,
        severity,
        message: `Protein short on ${context.proteinShortDays} days`,
      };
    case "restaurant_heavy":
      return {
        code,
        severity,
        message: `Restaurant-heavy days: ${context.restaurantHeavyDays}`,
      };
    case "logging_gaps":
      return {
        code,
        severity,
        message: `Logging gaps: ${context.missedDays} missed days`,
      };
    case "calorie_over": {
      const overPct = Math.round((context.caloriesRatio - 1) * 100);
      return {
        code,
        severity,
        message: `Last logged day ${overPct}% over ${context.calorieGoal} kcal goal`,
      };
    }
    case "on_track":
      return {
        code,
        severity,
        message: "On track vs goals this week",
      };
    default:
      return assertNever(code, "adjustment code");
  }
}

function lastLoggedDay(week: WeekSummary): DaySummary | undefined {
  for (let index = week.days.length - 1; index >= 0; index -= 1) {
    const day = week.days[index];
    if (day?.hasLog) {
      return day;
    }
  }
  return undefined;
}
