// Calendar helpers for the training pages. Days are "YYYY-MM-DD" keys in the
// coach's time zone; weeks run Monday through Sunday and are keyed by their Monday.
// No runtime imports, so scripts/*.test.mjs can load this file directly.

export const TRAINING_TIME_ZONE = "America/New_York";

const DAY_MS = 86_400_000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isDateKey(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const time = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export function dayKeyOf(epochSeconds: number, timeZone = TRAINING_TIME_ZONE): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(epochSeconds * 1000));
}

export function todayKey(now = Date.now()): string {
  return dayKeyOf(Math.floor(now / 1000));
}

export function addDays(day: string, days: number): string {
  return new Date(Date.parse(day + "T00:00:00Z") + days * DAY_MS).toISOString().slice(0, 10);
}

// Monday of the week containing `day`
export function weekStart(day: string): string {
  const weekday = new Date(day + "T00:00:00Z").getUTCDay(); // 0 = Sunday
  return addDays(day, -((weekday + 6) % 7));
}

export function weekDays(monday: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

function format(day: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
}

// "Thursday, December 3, 2026"
export function longDate(day: string): string {
  return format(day, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

// "Dec 3"
export function shortDate(day: string): string {
  return format(day, { month: "short", day: "numeric" });
}

// "Dec 3", or "Dec 25, 2024" when outside the year of `reference`
export function shortDateFrom(day: string, reference: string): string {
  return day.slice(0, 4) === reference.slice(0, 4)
    ? shortDate(day)
    : format(day, { month: "short", day: "numeric", year: "numeric" });
}

// "Thu"
export function weekdayName(day: string): string {
  return format(day, { weekday: "short" });
}

// "Nov 30 – Dec 6, 2026"
export function weekRange(monday: string): string {
  const sunday = addDays(monday, 6);
  const year = sunday.slice(0, 4);
  const startYear = monday.slice(0, 4);
  return `${shortDate(monday)}${startYear !== year ? `, ${startYear}` : ""} – ${shortDate(sunday)}, ${year}`;
}
