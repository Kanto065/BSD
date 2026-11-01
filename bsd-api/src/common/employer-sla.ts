// "Fast Responder" badge, computed from real applications, never set by hand. An employer qualifies when, among the
// applications that are at least 24 hours old, at least 3 exist and at least 80 percent were answered within 24 hours.

export const SLA_MS = 24 * 60 * 60_000;
export const SLA_MIN_APPLICATIONS = 3;
export const SLA_SHARE = 0.8;

export type SlaApplication = { createdAt: Date; respondedAt: Date | null };

export function isFastResponder(apps: readonly SlaApplication[], now: Date): boolean {
  const due = apps.filter((a) => now.getTime() - a.createdAt.getTime() >= SLA_MS);
  if (due.length < SLA_MIN_APPLICATIONS) return false;
  const quick = due.filter((a) => a.respondedAt && a.respondedAt.getTime() - a.createdAt.getTime() <= SLA_MS).length;
  return quick / due.length >= SLA_SHARE;
}
