import { reminderCopy } from "@/lib/nutrition/reminders";

export function ReminderBanner({ hasLogToday }: { hasLogToday: boolean }) {
  return (
    <div className="rounded-2xl border border-line bg-pine-soft px-4 py-3 text-sm text-pine">
      {reminderCopy(hasLogToday)}
    </div>
  );
}
