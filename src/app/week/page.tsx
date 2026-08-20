import { utcDaysAgo, utcToday } from "@/lib/dates";
import { goalAdjustments } from "@/lib/nutrition/adjustments";
import { summarizeWeek } from "@/lib/nutrition/summaries";
import { getStore } from "@/lib/store";
import { DEMO_CLIENT } from "@/lib/users";
import { WeekWorkspace } from "./week-workspace";

export const dynamic = "force-dynamic";

export default function WeekPage() {
  const from = utcDaysAgo(6);
  const today = utcToday();
  const summary = summarizeWeek(
    getStore().meals.filter((meal) => meal.userId === DEMO_CLIENT.id),
    from,
    DEMO_CLIENT.goals,
  );

  return (
    <WeekWorkspace
      from={from}
      today={today}
      initialUserId={DEMO_CLIENT.id}
      initialSummary={summary}
      initialAdjustments={goalAdjustments(summary, DEMO_CLIENT.goals)}
    />
  );
}
