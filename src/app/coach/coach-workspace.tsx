"use client";

import { useRef, useState } from "react";
import { AdherenceFlags } from "@/app/components/adherence-flags";
import { MacroStat } from "@/app/components/macro-stat";
import type { GoalAdjustment } from "@/lib/nutrition/adjustments";
import type { CoachMealSummary, CoachReport } from "@/lib/nutrition/reports";
import type { ContextTag } from "@/lib/nutrition/schema";
import type { WeekSummary } from "@/lib/nutrition/summaries";

export interface ClientOption {
  id: string;
  displayName: string;
}

const FALLBACK_CLIENTS: ClientOption[] = [
  { id: "demo-client", displayName: "Alex Chen" },
  { id: "demo-client-b", displayName: "Jordan Blake" },
];

type SafeItem = {
  name: string;
  quantity: number;
  unit: string;
  calories: number;
  proteinG: number;
  confidence: number;
  unknown: boolean;
};

type SafeMeal = {
  id: string;
  loggedAt: string;
  contextTag: ContextTag;
  items: SafeItem[];
  confidence: number;
};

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
    return users.length > 0 ? mergeClients(users) : FALLBACK_CLIENTS;
  } catch {
    return FALLBACK_CLIENTS;
  }
}

function mergeClients(fetched: ClientOption[]): ClientOption[] {
  const byId = new Map<string, ClientOption>();
  for (const client of [...FALLBACK_CLIENTS, ...fetched]) {
    byId.set(client.id, client);
  }
  return [...byId.values()];
}

function sanitizeMeal(meal: CoachMealSummary): SafeMeal {
  return {
    id: meal.id,
    loggedAt: meal.loggedAt,
    contextTag: meal.contextTag,
    confidence: meal.confidence,
    items: meal.items.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
      calories: item.nutrients.calories,
      proteinG: item.nutrients.proteinG,
      confidence: item.confidence,
      unknown: item.unknown,
    })),
  };
}

function labelForContext(tag: ContextTag): string {
  switch (tag) {
    case "home_cooked":
      return "Home-cooked";
    case "restaurant":
      return "Restaurant";
    case "packaged":
      return "Packaged";
    case "mixed":
      return "Mixed";
    default: {
      const exhaustive: never = tag;
      return exhaustive;
    }
  }
}

export function CoachWorkspace({
  from,
  to,
  initialUserId,
  initialReport,
  initialWeek,
  initialAdjustments,
}: {
  from: string;
  to: string;
  initialUserId: string;
  initialReport: CoachReport;
  initialWeek: WeekSummary;
  initialAdjustments: GoalAdjustment[];
}) {
  const requestSeq = useRef(0);
  const [userId, setUserId] = useState(initialUserId);
  const [clients, setClients] = useState(FALLBACK_CLIENTS);
  const [report, setReport] = useState(initialReport);
  const [week, setWeek] = useState(initialWeek);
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
      const [reportRes, weekRes, nextClients] = await Promise.all([
        fetch(`/api/reports/coach?userId=${nextUserId}&from=${from}&to=${to}`),
        fetch(`/api/summaries/week?userId=${nextUserId}&from=${from}`),
        fetchClients(),
      ]);
      if (seq !== requestSeq.current) {
        return;
      }
      if (!reportRes.ok || !weekRes.ok) {
        throw new Error("fetch failed");
      }
      const reportJson = (await reportRes.json()) as { report: CoachReport };
      const weekJson = (await weekRes.json()) as {
        summary: WeekSummary;
        adjustments?: GoalAdjustment[];
      };
      if (seq !== requestSeq.current) {
        return;
      }
      setClients(nextClients);
      setReport(reportJson.report);
      setWeek(weekJson.summary);
      setAdjustments(weekJson.adjustments ?? []);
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
  const meals = report.meals.map(sanitizeMeal);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.18em] text-muted">
            Pre-session brief
          </p>
          <h1 className="serif text-4xl mt-2">{clientName}</h1>
          <p className="text-muted mt-3 max-w-2xl">
            Structured intake only. Transcripts and photos stay on the client side so the
            session can start on strategy.
          </p>
          <p className="text-sm text-muted mt-2">
            {from} → {to}
            {status === "loading" ? " · Loading…" : null}
            {status === "error" ? " · Could not refresh this client." : null}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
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
          <a
            className="rounded-full bg-pine text-white px-5 py-2"
            href={`/api/export?userId=${userId}&from=${from}&to=${to}&format=coach-csv`}
          >
            Export CSV
          </a>
          <a
            className="rounded-full border border-line bg-card px-5 py-2"
            href={`/api/export?userId=${userId}&from=${from}&to=${to}&format=json`}
          >
            Export JSON
          </a>
        </div>
      </header>

      <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <MacroStat label="Calories" value={`${report.totals.calories}`} />
        <MacroStat label="Protein" value={`${report.totals.proteinG}g`} />
        <MacroStat label="Restaurant meals" value={`${report.restaurantMealCount}`} />
        <MacroStat label="Unknown items" value={`${report.unknownItemCount}`} />
        <MacroStat label="Logging days" value={`${report.loggingDays}`} />
      </section>

      <AdherenceFlags
        missedDays={week.missedDays}
        restaurantHeavyDays={week.restaurantHeavyDays}
        proteinShortDays={week.proteinShortDays}
        adjustments={adjustments}
      />

      <section className="space-y-4">
        {meals.length === 0 ? (
          <p className="text-muted rounded-3xl border border-line bg-card p-5">
            No structured meals in this window — logging gaps are the finding.
          </p>
        ) : (
          meals.map((meal) => (
            <article key={meal.id} className="rounded-3xl border border-line bg-card p-5">
              <div className="flex justify-between text-sm text-muted">
                <span>
                  {meal.loggedAt.replace("T", " ").slice(0, 16)} ·{" "}
                  {labelForContext(meal.contextTag)}
                </span>
                <span>{Math.round(meal.confidence * 100)}% confidence</span>
              </div>
              <ul className="mt-3 space-y-1">
                {meal.items.map((item, index) => (
                  <li key={`${meal.id}-${index}`}>
                    {item.quantity} {item.unit} {item.name} — {item.calories} kcal /{" "}
                    {item.proteinG}g protein · {Math.round(item.confidence * 100)}%
                    {item.unknown ? " · unknown" : ""}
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
