import { utcDaysAgo, utcToday } from "@/lib/dates";
import { toCoachReport } from "@/lib/nutrition/reports";
import { getStore } from "@/lib/store";
import { DEMO_CLIENT } from "@/lib/users";

export const dynamic = "force-dynamic";

export default function CoachPage() {
  const from = utcDaysAgo(6);
  const to = utcToday();
  const report = toCoachReport(
    getStore().meals.filter((meal) => meal.userId === DEMO_CLIENT.id),
    { userId: DEMO_CLIENT.id, from, to },
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.18em] text-muted">Coach report</p>
          <h1 className="serif text-4xl mt-2">{DEMO_CLIENT.displayName}</h1>
          <p className="text-muted mt-3 max-w-2xl">
            Structured intake only. Transcripts and photos stay on the client side so the
            session can start on strategy.
          </p>
        </div>
        <a
          className="rounded-full bg-pine text-white px-5 py-2"
          href={`/api/export?userId=${DEMO_CLIENT.id}&format=coach-csv`}
        >
          Export CSV
        </a>
      </header>

      <section className="grid sm:grid-cols-4 gap-4">
        <Stat label="Calories" value={`${report.totals.calories}`} />
        <Stat label="Protein" value={`${report.totals.proteinG}g`} />
        <Stat label="Restaurant meals" value={`${report.restaurantMealCount}`} />
        <Stat label="Unknown items" value={`${report.unknownItemCount}`} />
      </section>

      <section className="space-y-4">
        {report.meals.length === 0 ? (
          <p className="text-muted">No structured meals in this window.</p>
        ) : (
          report.meals.map((meal) => (
            <article key={meal.id} className="rounded-3xl border border-line bg-card p-5">
              <div className="flex justify-between text-sm text-muted">
                <span>
                  {meal.loggedAt.replace("T", " ").slice(0, 16)} · {meal.contextTag}
                </span>
                <span>{Math.round(meal.confidence * 100)}% confidence</span>
              </div>
              <ul className="mt-3 space-y-1">
                {meal.items.map((item, index) => (
                  <li key={`${meal.id}-${index}`}>
                    {item.quantity} {item.unit} {item.name} — {item.nutrients.calories} kcal /{" "}
                    {item.nutrients.proteinG}g protein
                    {item.unknown ? " (range)" : ""}
                  </li>
                ))}
              </ul>
            </article>
          ))
        )}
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
