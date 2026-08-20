"use client";

import { useRef, useState } from "react";
import { AdherenceFlags } from "@/app/components/adherence-flags";
import { MacroStat } from "@/app/components/macro-stat";
import type { GoalAdjustment } from "@/lib/nutrition/adjustments";
import type { WeekSummary } from "@/lib/nutrition/summaries";

interface ClientOption {
  id: string;
  displayName: string;
}

const FALLBACK_CLIENTS: ClientOption[] = [
  { id: "demo-client", displayName: "Alex Chen" },
  { id: "demo-client-b", displayName: "Jordan Blake" },
];

async function fetchClients(): Promise<ClientOption[]> {
  try {
    const response = await fetch("/api/users?role=client");
    if (!response.ok) {
      return FALLBACK_CLIENTS;
    }
    const payload = (await response.json()) as { users?: ClientOption[] };
    const users = (payload.users ?? []).filter(
      (user) => typeof user.id === "string" && typeof user.displayName === "string",
    );
    if (users.length === 0) {
      return FALLBACK_CLIENTS;
    }
    const byId = new Map<string, ClientOption>();
    for (const client of [...FALLBACK_CLIENTS, ...users]) {
      byId.set(client.id, client);
    }
    return [...byId.values()];
  } catch {
    return FALLBACK_CLIENTS;
  }
}

export function WeekWorkspace({
  from,
  today,
  initialUserId,
  initialSummary,
  initialAdjustments,
}: {
  from: string;
  today: string;
  initialUserId: string;
  initialSummary: WeekSummary;
  initialAdjustments: GoalAdjustment[];
}) {
  const requestSeq = useRef(0);
  const [userId, setUserId] = useState(initialUserId);
  const [clients, setClients] = useState(FALLBACK_CLIENTS);
  const [summary, setSummary] = useState(initialSummary);
  const [adjustments, setAdjustments] = useState(initialAdjustments);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  async function hydrateClients() {
    const next = await fetchClients();
    setClients(next);
  }

  async function loadClient(nextUserId: string) {
    const seq = requestSeq.current + 1;
    requestSeq.current = seq;
    setUserId(nextUserId);
    setStatus("loading");
    try {
      const [response, nextClients] = await Promise.all([
        fetch(`/api/summaries/week?userId=${nextUserId}&from=${from}`),
        fetchClients(),
      ]);
      if (seq !== requestSeq.current) {
        return;
      }
      if (!response.ok) {
        throw new Error("fetch failed");
      }
      const json = (await response.json()) as {
        summary: WeekSummary;
        adjustments?: GoalAdjustment[];
      };
      if (seq !== requestSeq.current) {
        return;
      }
      setClients(nextClients);
      setSummary(json.summary);
      setAdjustments(json.adjustments ?? []);
      setStatus("idle");
    } catch {
      if (seq !== requestSeq.current) {
        return;
      }
      setStatus("error");
    }
  }

  const clientName =
    clients.find((client) => client.id === userId)?.displayName ?? userId;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.18em] text-muted">Seven days</p>
          <h1 className="serif text-4xl mt-2">Patterns, not just meals.</h1>
          <p className="text-muted mt-3 max-w-2xl">
            {clientName}. Streak {summary.loggingStreak} day
            {summary.loggingStreak === 1 ? "" : "s"}. Protein shortfalls and
            restaurant-heavy days surface here so a coach can intervene without
            reconstructing the week by hand.
          </p>
          <p className="text-sm text-muted mt-2">
            {from} → {summary.to}
            {status === "loading" ? " · Loading…" : null}
            {status === "error" ? " · Could not refresh this client." : null}
          </p>
        </div>
        <label className="text-sm text-muted">
          Client
          <select
            value={userId}
            onFocus={() => {
              void hydrateClients();
            }}
            onChange={(event) => {
              void loadClient(event.target.value);
            }}
            className="mt-1 block min-w-44 rounded-full border border-line bg-white/80 px-4 py-2 text-ink"
          >
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.displayName}
              </option>
            ))}
          </select>
        </label>
      </header>

      <section className="grid sm:grid-cols-3 gap-4">
        <MacroStat label="Calories" value={`${summary.totals.calories}`} />
        <MacroStat label="Protein" value={`${summary.totals.proteinG}g`} />
        <MacroStat label="Missed days" value={`${summary.missedDays.length}`} />
      </section>

      <AdherenceFlags
        missedDays={summary.missedDays}
        restaurantHeavyDays={summary.restaurantHeavyDays}
        proteinShortDays={summary.proteinShortDays}
        adjustments={adjustments}
      />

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
            {summary.days.map((day) => {
              const isToday = day.date === today;
              const flags = [
                day.hasLog ? null : "missed",
                summary.restaurantHeavyDays.includes(day.date)
                  ? "restaurant-heavy"
                  : null,
                summary.proteinShortDays.includes(day.date) ? "protein short" : null,
              ].filter(Boolean);

              return (
                <tr
                  key={day.date}
                  className={`border-t border-line ${isToday ? "bg-pine-soft/70" : ""}`}
                >
                  <td className="px-4 py-3">
                    {day.date}
                    {isToday ? (
                      <span className="ml-2 text-xs uppercase tracking-[0.16em] text-pine">
                        Today
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">{day.mealCount}</td>
                  <td className="px-4 py-3">{day.totals.calories}</td>
                  <td className="px-4 py-3">{day.totals.proteinG}g</td>
                  <td className="px-4 py-3 text-muted">
                    {flags.join(" · ") || "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
