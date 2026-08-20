export function utcToday(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function utcDaysAgo(days: number, now = new Date()): string {
  const date = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}
