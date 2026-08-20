"use client";

import { useState, type FormEvent } from "react";
import type { UserGoals } from "@/lib/nutrition/schema";

const GOAL_FIELDS = [
  { key: "calories", label: "kcal" },
  { key: "proteinG", label: "protein" },
  { key: "carbsG", label: "carbs" },
  { key: "fatG", label: "fat" },
  { key: "fiberG", label: "fiber" },
] as const;

export function GoalEditor({
  userId,
  goals,
  onApply,
  onSaved,
}: {
  userId: string;
  goals: UserGoals;
  onApply: (goals: UserGoals) => void;
  onSaved: () => void;
}) {
  const [draft, setDraft] = useState<UserGoals>(goals);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function updateField(key: keyof UserGoals, value: string) {
    const next = Number(value);
    setDraft((current) => ({
      ...current,
      [key]: Number.isFinite(next) ? next : 0,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    onApply(draft);
    try {
      const response = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goals: {
            calories: draft.calories,
            proteinG: draft.proteinG,
            carbsG: draft.carbsG,
            fatG: draft.fatG,
            fiberG: draft.fiberG,
          },
        }),
      });
      if (!response.ok) {
        setError("Could not save goals yet. Kept locally.");
        return;
      }
      onSaved();
    } catch {
      setError("Could not save goals yet. Kept locally.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="mt-3 space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {GOAL_FIELDS.map((field) => (
          <label key={field.key} className="text-xs text-muted">
            {field.label}
            <input
              type="number"
              min={0}
              step={field.key === "calories" ? 10 : 1}
              value={draft[field.key]}
              onChange={(event) => updateField(field.key, event.target.value)}
              className="mt-1 w-full rounded-xl border border-line bg-white/70 px-2 py-1.5 text-sm text-ink"
            />
          </label>
        ))}
      </div>
      <button
        type="submit"
        disabled={saving}
        className="rounded-full border border-line px-4 py-1.5 text-sm text-muted hover:text-ink disabled:opacity-60"
      >
        {saving ? "Saving…" : "Save goals"}
      </button>
      {error ? <p className="text-sm text-clay">{error}</p> : null}
    </form>
  );
}
