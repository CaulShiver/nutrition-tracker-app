import { utcDaysAgo, utcToday } from "@/lib/dates";
import { goalAdjustments } from "@/lib/nutrition/adjustments";
import { toCoachReport } from "@/lib/nutrition/reports";
import { summarizeWeek } from "@/lib/nutrition/summaries";
import { getStore } from "@/lib/store";
import { DEMO_CLIENT } from "@/lib/users";
import { CoachWorkspace } from "./coach-workspace";

export const dynamic = "force-dynamic";

export default function CoachPage() {
  const from = utcDaysAgo(6);
  const to = utcToday();
  const meals = getStore().meals.filter((meal) => meal.userId === DEMO_CLIENT.id);
  const report = toCoachReport(meals, { userId: DEMO_CLIENT.id, from, to });
  const week = summarizeWeek(meals, from, DEMO_CLIENT.goals);

  return (
    <CoachWorkspace
      from={from}
      to={to}
      initialUserId={DEMO_CLIENT.id}
      initialReport={report}
      initialWeek={week}
      initialAdjustments={goalAdjustments(week, DEMO_CLIENT.goals)}
    />
  );
}
