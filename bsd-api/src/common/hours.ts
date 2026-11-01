import { z } from "zod";

// Weekly opening hours for a Directory listing (Master Document, Directory sections 3 and 6: operating hours matrix
// and the Open Now badge). Times are Europe/London local, 24 hour "HH:MM". A closed day is null or missing.
// ponytail: no overnight spans (close must be after open) and no bank holidays. Add when a client listing needs them.

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];
export type Hours = Partial<Record<Day, { open: string; close: string } | null>>;

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use the 24 hour format, for example 09:00.");
const span = z
  .object({ open: time, close: time })
  .strict()
  .refine((s) => s.open < s.close, { message: "Closing time must be after opening time." });

export const hoursSchema = z.object(Object.fromEntries(DAYS.map((d) => [d, span.nullable().optional()])) as Record<Day, z.ZodOptional<z.ZodNullable<typeof span>>>).strict();

/** Returns clean hours, or null when the value is empty or not valid. */
export function parseHours(v: unknown): Hours | null {
  const r = hoursSchema.safeParse(v);
  if (!r.success) return null;
  return DAYS.some((d) => r.data[d]) ? (r.data as Hours) : null;
}

const LONDON = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** True or false when hours are known, null when the listing has none (the badge is then not shown). */
export function openNow(hours: unknown, now = new Date()): boolean | null {
  const h = parseHours(hours);
  if (!h) return null;
  const p = Object.fromEntries(LONDON.formatToParts(now).map((x) => [x.type, x.value]));
  const day = String(p.weekday).slice(0, 3).toLowerCase() as Day;
  const today = h[day];
  if (!today) return false;
  const hhmm = `${p.hour}:${p.minute}`;
  return hhmm >= today.open && hhmm < today.close;
}

/** A multipart form field: the hours matrix as a JSON string. Empty means none. */
export const hoursField = z
  .string()
  .optional()
  .transform((v, ctx): Hours | undefined => {
    if (!v?.trim()) return undefined;
    let raw: unknown;
    try {
      raw = JSON.parse(v);
    } catch {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Check the opening hours." });
      return z.NEVER;
    }
    const r = hoursSchema.safeParse(raw);
    if (!r.success) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: r.error.issues[0]?.message ?? "Check the opening hours." });
      return z.NEVER;
    }
    return parseHours(r.data) ?? undefined;
  });
