// National Minimum Wage check for job posts. The rates are NOT in code: they are a list in SiteSetting key "nmw" that an
// admin edits (age bands with an effective date each). Pure functions, so the rule is unit-tested without a database.

export type NmwRate = {
  band: string; // 21_PLUS, 18_20, UNDER_18, APPRENTICE (any key an admin adds)
  label: string;
  minAge: number | null;
  maxAge: number | null;
  pence: number; // per hour
  effectiveFrom: string; // YYYY-MM-DD
};

export const NMW_KEY = "nmw";

/** The rate that applies to a band on a date: the one with the latest effectiveFrom that is not after the date. */
export function rateFor(rates: readonly NmwRate[], band: string, onDate: string): NmwRate | null {
  let best: NmwRate | null = null;
  for (const r of rates) {
    if (r.band === band && r.effectiveFrom <= onDate && (!best || r.effectiveFrom > best.effectiveFrom)) best = r;
  }
  return best;
}

/** The bands that have a rate in force on this date, latest rate each. */
export function currentRates(rates: readonly NmwRate[], onDate: string): NmwRate[] {
  const bands = [...new Set(rates.map((r) => r.band))];
  return bands.map((b) => rateFor(rates, b, onDate)).filter((r): r is NmwRate => r !== null);
}

export type PayCheck = { ok: true; minimumPence: number } | { ok: false; minimumPence: number | null; message: string };

const gbp = (pence: number) => `£${(pence / 100).toFixed(2)}`;

export function checkPay(rates: readonly NmwRate[], band: string, payPence: number, onDate: string): PayCheck {
  const r = rateFor(rates, band, onDate);
  if (!r) return { ok: false, minimumPence: null, message: "The minimum wage for this age band is not set yet. Please contact the BayConnect team." };
  if (payPence < r.pence) return { ok: false, minimumPence: r.pence, message: `Pay is below the National Minimum Wage for this age band (${gbp(r.pence)} per hour from ${r.effectiveFrom}).` };
  return { ok: true, minimumPence: r.pence };
}

/** Reads the stored setting; anything malformed is ignored rather than trusted. */
export function parseRates(value: unknown): NmwRate[] {
  const list = (value as { rates?: unknown } | null)?.rates;
  if (!Array.isArray(list)) return [];
  return list.filter(
    (r): r is NmwRate => !!r && typeof r.band === "string" && typeof r.label === "string" && Number.isInteger(r.pence) && r.pence > 0 && /^\d{4}-\d{2}-\d{2}$/.test(r.effectiveFrom),
  );
}
