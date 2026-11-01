// UKVI weekly work hours tracker (MOD-006). Pure functions, no database, no clock of their own.
//
// The week runs Monday 00:00 to Sunday 23:59:59.999 in Europe/London, so a clock-change week is 167 or 169 hours long
// and the boundaries are real instants, not "now minus N days". Hours are self-reported by the member. Nothing here
// verifies off-platform work and nothing here is legal advice.

export const AMBER_HOURS = 17;
export const LOCK_HOURS = 19.5;
export const WEEKLY_LIMIT = 20;
export const LOCKED_MESSAGE = "UKVI Weekly Hour Limit Reached";
// Client text (master document 2.5), word for word.
export const UKVI_DISCLAIMER =
  "Notice: This tool is a self-management aid for students. BayConnect does not independently verify off-platform employment. Users remain strictly responsible for maintaining their statutory UKVI visa limits.";

const TZ = "Europe/London";
const fmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", weekday: "short",
});
const WEEKDAY = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 } as const;

type Parts = { y: number; m: number; d: number; h: number; mi: number; s: number; dow: number };

function londonParts(at: Date): Parts {
  const p: Record<string, string> = {};
  for (const x of fmt.formatToParts(at)) p[x.type] = x.value;
  return { y: +p.year!, m: +p.month!, d: +p.day!, h: +p.hour!, mi: +p.minute!, s: +p.second!, dow: WEEKDAY[p.weekday as keyof typeof WEEKDAY] };
}

/** Minutes London is ahead of UTC at this instant (0 in winter, 60 in summer). */
function offsetMinutes(at: Date): number {
  const p = londonParts(at);
  return (Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(at.getTime() / 1000) * 1000) / 60_000;
}

/** The instant at which the London wall clock shows this date and time. */
export function londonInstant(y: number, m: number, d: number, h = 0, mi = 0): Date {
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const first = guess - offsetMinutes(new Date(guess)) * 60_000;
  return new Date(guess - offsetMinutes(new Date(first)) * 60_000);
}

const iso = (y: number, m: number, d: number) => `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const addDays = (y: number, m: number, d: number, n: number) => {
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
};

export type Week = { start: Date; end: Date; mondayDate: string; sundayDate: string };

/** The London week that contains `now`. start is inclusive, end is the next Monday 00:00 (exclusive). */
export function londonWeek(now: Date): Week {
  const p = londonParts(now);
  const mon = addDays(p.y, p.m, p.d, -p.dow);
  const sun = addDays(mon.y, mon.m, mon.d, 6);
  const next = addDays(mon.y, mon.m, mon.d, 7);
  return {
    start: londonInstant(mon.y, mon.m, mon.d),
    end: londonInstant(next.y, next.m, next.d),
    mondayDate: iso(mon.y, mon.m, mon.d),
    sundayDate: iso(sun.y, sun.m, sun.d),
  };
}

/** Today's date on the London calendar, as YYYY-MM-DD. */
export function londonDate(now: Date): string {
  const p = londonParts(now);
  return iso(p.y, p.m, p.d);
}

/** Where a day the member picked is stored: midday London time, so no clock change can move it to another day. */
export function workedAtForDate(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return londonInstant(y!, m!, d!, 12, 0);
}

export type HourEntry = { workedAt: Date; hours: number };
export type Term = { startsOn: string; endsOn: string }; // YYYY-MM-DD, inclusive
export type WeekStatusName = "SAFE" | "AMBER" | "LOCKED";
export type WeekStatus = {
  status: WeekStatusName;
  hours: number;
  remaining: number;
  limit: number;
  termTime: boolean;
  /** True when the 17 and 19.5 hour rules apply to this person (a STUDENT badge). Otherwise the status is always SAFE. */
  tracked: boolean;
  weekStart: Date;
  weekEnd: Date;
};

/** True when any day of the week falls inside a term period. With no term periods set, every week counts as term time. */
export function isTermWeek(week: Pick<Week, "mondayDate" | "sundayDate">, terms: readonly Term[]): boolean {
  if (terms.length === 0) return true;
  return terms.some((t) => t.startsOn <= week.sundayDate && t.endsOn >= week.mondayDate);
}

/**
 * Status of the current London week. SAFE below 17 hours, AMBER from 17, LOCKED from 19.5, but only for a student
 * in a term-time week. Anyone else, and any vacation week, is SAFE (the hours are still totalled for display).
 */
export function weekStatus(input: { now: Date; entries: readonly HourEntry[]; terms: readonly Term[]; isStudent: boolean }): WeekStatus {
  const week = londonWeek(input.now);
  const startMs = week.start.getTime();
  const endMs = week.end.getTime();
  const total = input.entries.reduce((sum, e) => {
    const t = e.workedAt.getTime();
    return t >= startMs && t < endMs ? sum + e.hours : sum;
  }, 0);
  const hours = Math.round(total * 100) / 100;
  const termTime = isTermWeek(week, input.terms);
  const tracked = input.isStudent && termTime;
  const status: WeekStatusName = tracked && hours >= LOCK_HOURS ? "LOCKED" : tracked && hours >= AMBER_HOURS ? "AMBER" : "SAFE";
  return {
    status, hours, remaining: Math.max(0, Math.round((WEEKLY_LIMIT - hours) * 100) / 100), limit: WEEKLY_LIMIT, termTime, tracked,
    weekStart: week.start, weekEnd: week.end,
  };
}
