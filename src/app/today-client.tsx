"use client";

import { useCallback, useEffect, useState } from "react";
import { GoalEditor } from "@/app/components/goal-editor";
import { PhotoFallback, type PhotoFallbackSubmit } from "@/app/components/photo-fallback";
import { ReminderBanner } from "@/app/components/reminder-banner";
import { enqueue, flushQueue, pendingCount } from "@/lib/client/offline-queue";
import { subscribeActiveUser } from "@/lib/client/active-user";
import {
  CONTEXT_TAGS,
  type ContextTag,
  type MealEntry,
  type MealSource,
  type UserGoals,
} from "@/lib/nutrition/schema";
import type { DaySummary } from "@/lib/nutrition/summaries";

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const DEFAULT_GOALS: UserGoals = {
  calories: 2200,
  proteinG: 135,
  carbsG: 220,
  fatG: 70,
  fiberG: 30,
};

export function TodayClient({
  today,
  initialMeals,
  initialSummary,
  initialUserId,
}: {
  today: string;
  initialMeals: MealEntry[];
  initialSummary: DaySummary;
  initialUserId: string;
}) {
  const [userId, setUserId] = useState(initialUserId);
  const [transcript, setTranscript] = useState("");
  const [contextTag, setContextTag] = useState<ContextTag>("home_cooked");
  const [meals, setMeals] = useState(initialMeals);
  const [summary, setSummary] = useState(initialSummary);
  const [goalsByUser, setGoalsByUser] = useState<Record<string, UserGoals>>({
    [initialUserId]: DEFAULT_GOALS,
  });
  const [listening, setListening] = useState(false);
  const [queued, setQueued] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [photoThumbs, setPhotoThumbs] = useState<Record<string, string>>({});

  const goals = goalsByUser[userId] ?? DEFAULT_GOALS;

  const refresh = useCallback(
    async (id: string) => {
      await flushQueue();
      setQueued(pendingCount());
      try {
        const [mealRes, sumRes] = await Promise.all([
          fetch(`/api/meals?userId=${encodeURIComponent(id)}&from=${today}&to=${today}`),
          fetch(`/api/summaries/day?userId=${encodeURIComponent(id)}&date=${today}`),
        ]);
        if (!mealRes.ok || !sumRes.ok) {
          setError("Could not refresh today’s log.");
          return;
        }
        const mealJson = (await mealRes.json()) as { meals: MealEntry[] };
        const sumJson = (await sumRes.json()) as { summary: DaySummary };
        setMeals(mealJson.meals);
        setSummary(sumJson.summary);
      } catch {
        setError("Could not refresh today’s log.");
      }
    },
    [today],
  );

  useEffect(() => {
    const onOnline = () => {
      void refresh(userId);
    };
    const unsubscribe = subscribeActiveUser((nextId) => {
      setUserId(nextId);
      void refresh(nextId);
    });
    window.addEventListener("online", onOnline);
    return () => {
      unsubscribe();
      window.removeEventListener("online", onOnline);
    };
  }, [refresh, userId]);

  async function submitLog(
    text: string,
    source: MealSource,
    extras?: { photoRef?: string; previewUrl?: string },
  ) {
    const trimmed = text.trim();
    if (!trimmed) {
      setError(source === "photo" ? "What is it?" : "Say or type a meal first.");
      return;
    }
    setError(null);
    const clientRequestId = crypto.randomUUID();
    const payload = {
      userId,
      clientRequestId,
      source,
      contextTag,
      transcript: trimmed,
      photoRef: extras?.photoRef,
    };
    const previewUrl = extras?.previewUrl;
    if (previewUrl) {
      setPhotoThumbs((current) => ({ ...current, [clientRequestId]: previewUrl }));
    }
    try {
      if (!navigator.onLine) {
        enqueue(payload);
        setQueued(pendingCount());
        setTranscript("");
        return;
      }
      await fetch("/api/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setTranscript("");
      await refresh(userId);
    } catch {
      enqueue(payload);
      setQueued(pendingCount());
      setTranscript("");
    }
  }

  function handlePhoto(input: PhotoFallbackSubmit) {
    void submitLog(input.caption, "photo", {
      photoRef: `photo:${input.filename}`,
      previewUrl: input.previewUrl,
    });
  }

  function startVoice() {
    const SpeechRecognitionCtor =
      (
        window as Window & {
          SpeechRecognition?: new () => SpeechRecognitionLike;
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).SpeechRecognition ??
      (
        window as Window & {
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setError("Voice is not available in this browser. Type the meal instead.");
      return;
    }
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript ?? "";
      setTranscript(spoken);
      void submitLog(spoken, "voice");
    };
    recognition.onerror = () => {
      setListening(false);
      setError("Voice capture failed. Use text fallback.");
    };
    recognition.onend = () => setListening(false);
    setListening(true);
    recognition.start();
  }

  async function correctQuantity(meal: MealEntry, itemIndex: number, quantity: number) {
    await fetch(`/api/meals/${meal.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemIndex, quantity }),
    });
    await refresh(userId);
  }

  async function removeMeal(id: string) {
    await fetch(`/api/meals/${id}`, { method: "DELETE" });
    await refresh(userId);
  }

  const showReminder = summary.reminderDue || meals.length === 0;

  return (
    <div className="space-y-6">
      {showReminder ? <ReminderBanner hasLogToday={meals.length > 0} /> : null}
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-3xl bg-card border border-line p-6 shadow-[0_20px_60px_rgba(28,25,21,0.06)]">
          <p className="text-sm uppercase tracking-[0.18em] text-muted">Voice first</p>
          <h1 className="serif text-4xl mt-2 leading-tight">Log the meal in one breath.</h1>
          <p className="mt-3 text-muted max-w-xl">
            Speak it, shortcut it, or type it. Estimates stay honest about restaurant
            uncertainty, and corrections teach the next log.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {CONTEXT_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setContextTag(tag)}
                className={`rounded-full px-3 py-1.5 text-sm border ${
                  contextTag === tag
                    ? "bg-pine text-white border-pine"
                    : "border-line text-muted hover:text-ink"
                }`}
              >
                {labelForTag(tag)}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={startVoice}
            className="mt-6 w-full rounded-2xl bg-clay text-white py-4 text-lg font-medium hover:brightness-110"
          >
            {listening ? "Listening…" : "Speak a meal"}
          </button>

          <PhotoFallback onSubmit={handlePhoto} />

          <label className="mt-4 block text-sm text-muted">
            Text fallback
            <textarea
              value={transcript}
              onChange={(event) => setTranscript(event.target.value)}
              placeholder="two scrambled eggs and a slice of toast"
              className="mt-2 w-full min-h-24 rounded-2xl border border-line bg-white/70 p-3 text-ink"
            />
          </label>
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              onClick={() => void submitLog(transcript, "text")}
              className="rounded-full bg-pine text-white px-5 py-2"
            >
              Log meal
            </button>
            <p className="self-center text-sm text-muted">
              {queued > 0 ? `${queued} queued offline` : "Commands: add, edit, delete last meal"}
            </p>
          </div>
          {error ? <p className="mt-3 text-sm text-clay">{error}</p> : null}
        </section>

        <aside className="space-y-6">
          <section className="rounded-3xl bg-pine text-white p-6">
            <p className="text-sm text-white/70">Today vs {goals.proteinG}g protein</p>
            <p className="serif text-5xl mt-2">{summary.totals.proteinG}g</p>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <Macro label="Calories" value={`${summary.totals.calories}`} goal={`${goals.calories}`} />
              <Macro label="Carbs" value={`${summary.totals.carbsG}g`} goal={`${goals.carbsG}g`} />
              <Macro label="Fat" value={`${summary.totals.fatG}g`} goal={`${goals.fatG}g`} />
              <Macro label="Fiber" value={`${summary.totals.fiberG}g`} goal={`${goals.fiberG}g`} />
            </div>
          </section>

          <section className="rounded-3xl border border-line bg-card p-5">
            <h2 className="serif text-2xl">Goals</h2>
            <p className="mt-1 text-sm text-muted">Adjust targets without leaving today.</p>
            <GoalEditor
              key={userId}
              userId={userId}
              goals={goals}
              onApply={(next) =>
                setGoalsByUser((current) => ({
                  ...current,
                  [userId]: next,
                }))
              }
              onSaved={() => void refresh(userId)}
            />
          </section>

          <section className="rounded-3xl border border-line bg-card p-5 space-y-4">
            <h2 className="serif text-2xl">Logged</h2>
            {meals.length === 0 ? (
              <p className="text-muted text-sm">Nothing yet. Voice is faster than searching a database.</p>
            ) : (
              meals.map((meal) => (
                <MealCard
                  key={meal.id}
                  meal={meal}
                  previewUrl={photoThumbs[meal.clientRequestId]}
                  onCorrect={correctQuantity}
                  onRemove={removeMeal}
                />
              ))
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function MealCard({
  meal,
  previewUrl,
  onCorrect,
  onRemove,
}: {
  meal: MealEntry;
  previewUrl?: string;
  onCorrect: (meal: MealEntry, itemIndex: number, quantity: number) => void;
  onRemove: (id: string) => void;
}) {
  const showRange = meal.totals.caloriesLow !== meal.totals.caloriesHigh;

  return (
    <article className="border-t border-line pt-4 first:border-0 first:pt-0">
      <div className="flex justify-between gap-3">
        <p className="text-sm text-muted">
          {labelForSource(meal.source)} · {labelForTag(meal.contextTag)} ·{" "}
          {Math.round(meal.confidence * 100)}% confidence
        </p>
        <button type="button" className="text-sm text-clay" onClick={() => void onRemove(meal.id)}>
          Delete
        </button>
      </div>
      {previewUrl ? (
        // Local object URL only — the server never receives or returns image bytes.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewUrl}
          alt={meal.transcript ?? "Logged meal photo"}
          className="mt-3 h-16 w-16 rounded-xl object-cover border border-line"
        />
      ) : null}
      <ul className="mt-2 space-y-2">
        {meal.items.map((item, index) => (
          <li key={`${meal.id}-${index}`} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              {item.name}
              {item.unknown ? (
                <span className="rounded-full border border-line px-2 py-0.5 text-xs text-muted">
                  unknown
                </span>
              ) : null}
            </span>
            <label className="text-sm text-muted">
              qty
              <input
                type="number"
                min={0.25}
                step={0.25}
                defaultValue={item.quantity}
                className="ml-2 w-16 rounded-md border border-line bg-white px-2 py-1 text-ink"
                onBlur={(event) => {
                  const next = Number(event.target.value);
                  if (!Number.isNaN(next) && next !== item.quantity) {
                    onCorrect(meal, index, next);
                  }
                }}
              />
            </label>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm">
        {meal.totals.calories} kcal · {meal.totals.proteinG}g protein
        {showRange ? (
          <span className="text-muted">
            {" "}
            ({meal.totals.caloriesLow}–{meal.totals.caloriesHigh})
          </span>
        ) : null}
      </p>
    </article>
  );
}

function Macro({ label, value, goal }: { label: string; value: string; goal: string }) {
  return (
    <div>
      <p className="text-white/70">{label}</p>
      <p className="text-lg">
        {value} <span className="text-white/50 text-sm">/ {goal}</span>
      </p>
    </div>
  );
}

function labelForTag(tag: ContextTag): string {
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

function labelForSource(source: MealSource): string {
  switch (source) {
    case "voice":
      return "Voice";
    case "text":
      return "Text";
    case "photo":
      return "Photo";
    case "shortcut":
      return "Shortcut";
    default: {
      const exhaustive: never = source;
      return exhaustive;
    }
  }
}
