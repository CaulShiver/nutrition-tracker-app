import type { GoalAdjustment } from "@/lib/nutrition/adjustments";

function FlagGroup({
  label,
  dates,
}: {
  label: string;
  dates: string[];
}) {
  return (
    <div>
      <p className="text-sm text-muted">{label}</p>
      {dates.length === 0 ? (
        <p className="mt-2 text-sm">None</p>
      ) : (
        <ul className="mt-2 flex flex-wrap gap-2">
          {dates.map((date) => (
            <li
              key={date}
              className="rounded-full bg-pine-soft px-3 py-1 text-sm text-pine"
            >
              {date}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AdherenceFlags({
  missedDays,
  restaurantHeavyDays,
  proteinShortDays,
  adjustments = [],
}: {
  missedDays: string[];
  restaurantHeavyDays: string[];
  proteinShortDays: string[];
  adjustments?: GoalAdjustment[];
}) {
  return (
    <section className="rounded-3xl border border-line bg-card p-5">
      <h2 className="serif text-2xl">Adherence flags</h2>
      <div className="mt-4 grid gap-5 sm:grid-cols-3">
        <FlagGroup label="Missed days" dates={missedDays} />
        <FlagGroup label="Restaurant-heavy" dates={restaurantHeavyDays} />
        <FlagGroup label="Protein short" dates={proteinShortDays} />
      </div>
      {adjustments.length > 0 ? (
        <ul className="mt-5 space-y-2">
          {adjustments.map((item) => (
            <li key={item.code} className="text-sm">
              <span className="uppercase tracking-[0.14em] text-muted">
                {item.severity}
              </span>
              <span className="ml-2">{item.message}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
