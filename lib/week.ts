export const WEEK_TIME_ZONE = "America/New_York";

const DAY_SECONDS = 86_400;

/** Calendar date (YYYY-MM-DD) for an epoch in the given IANA timezone. */
export function dateKeyInZone(epochSeconds: number, timeZone = WEEK_TIME_ZONE): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(epochSeconds * 1000));
}

function weekdayShortInZone(epochSeconds: number, timeZone = WEEK_TIME_ZONE): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
  }).format(new Date(epochSeconds * 1000));
}

/** An epoch (seconds) that falls on the given calendar day in `timeZone`. */
export function epochOnDateInZone(date: string, timeZone = WEEK_TIME_ZONE): number {
  const [year, month, day] = date.split("-").map(Number);
  // Noon UTC is usually the right calendar day in America/New_York; nudge if not.
  let ms = Date.UTC(year, month - 1, day, 17, 0, 0);
  for (let i = 0; i < 48; i++) {
    if (dateKeyInZone(ms / 1000, timeZone) === date) return Math.floor(ms / 1000);
    ms += (dateKeyInZone(ms / 1000, timeZone) < date ? 1 : -1) * 3_600_000;
  }
  return Math.floor(ms / 1000);
}

function addDaysToDateKey(date: string, days: number, timeZone = WEEK_TIME_ZONE): string {
  return dateKeyInZone(epochOnDateInZone(date, timeZone) + days * DAY_SECONDS, timeZone);
}

const WEEKDAY_OFFSET: Record<string, number> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

/** Monday (YYYY-MM-DD in zone) of the week containing `date`. Weeks are Mon–Sun. */
export function mondayOfWeek(date: string, timeZone = WEEK_TIME_ZONE): string {
  const epoch = epochOnDateInZone(date, timeZone);
  const offset = WEEKDAY_OFFSET[weekdayShortInZone(epoch, timeZone)] ?? 0;
  return addDaysToDateKey(date, -offset, timeZone);
}

export function sundayOfWeek(monday: string, timeZone = WEEK_TIME_ZONE): string {
  return addDaysToDateKey(monday, 6, timeZone);
}

export function shiftWeek(monday: string, weeks: number, timeZone = WEEK_TIME_ZONE): string {
  return addDaysToDateKey(monday, weeks * 7, timeZone);
}

export function currentWeekMonday(now = new Date(), timeZone = WEEK_TIME_ZONE): string {
  return mondayOfWeek(dateKeyInZone(now.getTime() / 1000, timeZone), timeZone);
}

/** Inclusive list of the seven YYYY-MM-DD dates in the Mon–Sun week. */
export function weekDates(monday: string, timeZone = WEEK_TIME_ZONE): string[] {
  return Array.from({ length: 7 }, (_, i) => addDaysToDateKey(monday, i, timeZone));
}

/** Half-open UTC epoch range covering the local Mon–Sun week. */
export function weekEpochRange(
  monday: string,
  timeZone = WEEK_TIME_ZONE
): { startEpoch: number; endEpoch: number } {
  const nextMonday = shiftWeek(monday, 1, timeZone);
  // Walk to the first second of each local calendar day.
  const startEpoch = startOfLocalDay(monday, timeZone);
  const endEpoch = startOfLocalDay(nextMonday, timeZone);
  return { startEpoch, endEpoch };
}

function startOfLocalDay(date: string, timeZone: string): number {
  let low = epochOnDateInZone(date, timeZone) - DAY_SECONDS;
  let high = epochOnDateInZone(date, timeZone) + DAY_SECONDS;
  while (low + 1 < high) {
    const mid = Math.floor((low + high) / 2);
    if (dateKeyInZone(mid, timeZone) >= date) high = mid;
    else low = mid;
  }
  return high;
}

export function formatWeekLabel(monday: string, timeZone = WEEK_TIME_ZONE): string {
  const sunday = sundayOfWeek(monday, timeZone);
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const start = fmt.format(new Date(epochOnDateInZone(monday, timeZone) * 1000));
  const end = fmt.format(new Date(epochOnDateInZone(sunday, timeZone) * 1000));
  return `${start} – ${end}`;
}

export function parseWeekParam(value: string | null | undefined, timeZone = WEEK_TIME_ZONE): string {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return mondayOfWeek(value, timeZone);
  }
  return currentWeekMonday(new Date(), timeZone);
}
