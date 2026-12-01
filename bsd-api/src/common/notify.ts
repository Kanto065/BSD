import type { NotificationGroup, PrismaClient } from "@prisma/client";
import type { FastifyBaseLogger } from "fastify";

// Cross-Module Smart Notification Matrix (Handoff Package 3.1). Modules call notify() after their own action succeeded.
// Best-effort: a failure is logged and swallowed, so the bell can never break a booking, a reply or a scan.
// No realtime channel: the bell reads the table when it opens.

export type NotifyInput = { group: NotificationGroup; title: string; body: string; href?: string };

/** Bell title for the sender when an owner answers a Housing or Privacy Shield message. */
export const replyTitle = (decision?: "approve" | "decline") =>
  decision === "approve" ? "Contact request approved" : decision === "decline" ? "Contact request declined" : "New reply to your message";

export async function notify(db: Pick<PrismaClient, "notification">, userId: string | null | undefined, n: NotifyInput, log?: Pick<FastifyBaseLogger, "warn">): Promise<void> {
  if (!userId) return;
  try {
    await db.notification.create({ data: { userId, group: n.group, title: n.title.slice(0, 120), body: n.body.slice(0, 300), href: n.href ?? null } });
  } catch (err) {
    log?.warn({ err, group: n.group }, "notification not written");
  }
}
