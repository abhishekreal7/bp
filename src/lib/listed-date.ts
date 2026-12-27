export const DAY_MS = 86_400_000;

export function listedDateFilter(value: unknown): string {
  if (value === "today" || value === "week") return value;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value && !value.startsWith("0000") ? value : "";
}

export function listedDateWindow(filter: string, now: number) {
  if (!filter) return undefined;
  const dayStart = Math.floor(now / DAY_MS) * DAY_MS;
  const start = filter === "today" || filter === "week"
    ? dayStart - (filter === "week" ? 6 * DAY_MS : 0)
    : Date.parse(filter + "T00:00:00Z");
  return { start, end: (filter === "week" ? dayStart : start) + DAY_MS };
}
