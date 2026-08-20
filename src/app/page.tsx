import { utcToday } from "@/lib/dates";
import { summarizeDay } from "@/lib/nutrition/summaries";
import { getStore } from "@/lib/store";
import { DEMO_CLIENT } from "@/lib/users";
import { TodayClient } from "./today-client";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const today = utcToday();
  const meals = getStore().meals.filter(
    (meal) => meal.userId === DEMO_CLIENT.id && !meal.deletedAt && meal.loggedAt.startsWith(today),
  );
  const summary = summarizeDay(
    getStore().meals.filter((meal) => meal.userId === DEMO_CLIENT.id),
    today,
    DEMO_CLIENT.goals,
  );

  return (
    <TodayClient
      today={today}
      initialMeals={meals}
      initialSummary={summary}
      initialUserId={DEMO_CLIENT.id}
    />
  );
}
