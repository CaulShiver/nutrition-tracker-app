import { utcDaysAgo } from "@/lib/dates";
import { summarizeWeek } from "@/lib/nutrition/summaries";
import { getStore } from "@/lib/store";
import { DEMO_CLIENT } from "@/lib/users";

export const dynamic = "force-dynamic";

export default function WeekPage() {
  const from = utcDaysAgo(6);
  const summary = summarizeWeek(
    getStore().meals.filter((meal) => meal.userId === DEMO_CLIENT.id),
    from,
    DEMO_CLIENT.goals,
  );

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm uppercase tracking-[0.18em] text-muted">Seven days</p>
        <h1 className="serif text-4xl mt-2">Patterns, not just meals.</h1>
        <p className="text-muted mt-3 max-w-2xl">
          Streak {summary.loggingStreak} day{summary.loggingStreak === 1 ? "" : "s"}. Protein
          shortfalls and restaurant-heavy days surface here so a coach can intervene without
          reconstructing the week by hand.
        </p>
      </header>

      <section className="grid sm:grid-cols-3 gap-4">
        <Stat label="Calories" value={`${summary.totals.calories}`} />
        <Stat label="Protein" value={`${summary.totals.proteinG}g`} />
        <Stat label="Missed days" value={`${summary.missedDays.length}`} />
      </section>

      <section className="rounded-3xl border border-line bg-card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-pine-soft text-pine">
            <tr>
              <th className="px-4 py-3">Day</th>
              <th className="px-4 py-3">Meals</th>
              <th className="px-4 py-3">Calories</th>
              <th className="px-4 py-3">Protein</th>
              <th className="px-4 py-3">Flags</th>
            </tr>
          </thead>
          <tbody>
            {summary.days.map((day) => (
              <tr key={day.date} className="border-t border-line">
                <td className="px-4 py-3">{day.date}</td>
                <td className="px-4 py-3">{day.mealCount}</td>
                <td className="px-4 py-3">{day.totals.calories}</td>
                <td className="px-4 py-3">{day.totals.proteinG}g</td>
                <td className="px-4 py-3 text-muted">
                  {[
                    day.hasLog ? null : "missed",
                    summary.restaurantHeavyDays.includes(day.date)
                      ? "restaurant-heavy"
                      : null,
                    summary.proteinShortDays.includes(day.date) ? "protein short" : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-line bg-card p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="serif text-3xl mt-1">{value}</p>
    </div>
  );
}
