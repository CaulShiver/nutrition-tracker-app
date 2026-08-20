const QUEUE_KEY = "nourish-pending-meals";

export interface QueuedMeal {
  userId: string;
  clientRequestId: string;
  source: "voice" | "text" | "photo" | "shortcut";
  contextTag: "home_cooked" | "restaurant" | "packaged" | "mixed";
  transcript: string;
  photoRef?: string;
}

export function enqueue(payload: QueuedMeal): void {
  const next = [...readQueue(), payload];
  localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
}

export function pendingCount(): number {
  if (typeof window === "undefined") {
    return 0;
  }
  return readQueue().length;
}

export async function flushQueue(): Promise<number> {
  if (typeof window === "undefined" || !navigator.onLine) {
    return 0;
  }
  const queue = readQueue();
  if (queue.length === 0) {
    return 0;
  }
  const remaining: QueuedMeal[] = [];
  for (const item of queue) {
    try {
      const response = await fetch("/api/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      if (!response.ok) {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }
  localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  return queue.length - remaining.length;
}

function readQueue(): QueuedMeal[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedMeal[]) : [];
  } catch {
    return [];
  }
}
