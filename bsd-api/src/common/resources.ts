// MOD-009 Resources: pure helpers.

const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const DOW = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 } as const;

/** London weekday (0 = Monday) and minutes since midnight. */
export function londonClock(now: Date): { weekday: number; minutes: number } {
  const p: Record<string, string> = {};
  for (const x of fmt.formatToParts(now)) p[x.type] = x.value;
  return { weekday: DOW[p.weekday as keyof typeof DOW], minutes: +p.hour! * 60 + +p.minute! };
}

const toMin = (t: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t);
  return m ? +m[1]! * 60 + +m[2]! : null;
};

export type DropInLike = { weekday: number | null; opensAt: string | null; closesAt: string | null };
export type DropInState = "OPEN_NOW" | "TODAY" | "LATER" | "TBC";

/** OPEN_NOW inside the session window today, TODAY if it is today but not open, LATER on another day, TBC when no times are set. */
export function dropInState(s: DropInLike, now = new Date()): DropInState {
  const open = s.opensAt ? toMin(s.opensAt) : null;
  const close = s.closesAt ? toMin(s.closesAt) : null;
  if (s.weekday == null || open == null || close == null) return "TBC";
  const c = londonClock(now);
  if (c.weekday !== s.weekday) return "LATER";
  return c.minutes >= open && c.minutes < close ? "OPEN_NOW" : "TODAY";
}

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
