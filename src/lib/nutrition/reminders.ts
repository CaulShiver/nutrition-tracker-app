export interface RemindParams {
  hasLogToday: boolean;
  hour: number;
  reminderHoursWithoutLog: number;
  lastMealAt?: string;
  now: Date;
}

const REMINDER_BASE_HOUR = 12;

export function shouldRemind(params: RemindParams): boolean {
  const { hasLogToday, hour, reminderHoursWithoutLog, lastMealAt, now } = params;
  const lateWithoutLog =
    !hasLogToday && hour >= REMINDER_BASE_HOUR + reminderHoursWithoutLog;
  if (lateWithoutLog) {
    return true;
  }

  if (!lastMealAt) {
    return false;
  }

  const lastMeal = new Date(lastMealAt);
  if (Number.isNaN(lastMeal.getTime())) {
    return false;
  }

  const elapsedHours = (now.getTime() - lastMeal.getTime()) / (1000 * 60 * 60);
  return elapsedHours >= reminderHoursWithoutLog;
}

export function reminderCopy(hasLogToday: boolean): string {
  if (hasLogToday) {
    return "Add another meal when you eat again.";
  }
  return "No meals logged yet today.";
}
