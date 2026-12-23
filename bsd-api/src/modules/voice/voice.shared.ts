import type { Prisma, PrismaClient } from "@prisma/client";
import { badgesFor, bannersFor, excerpt, petitionProgress, refLabel, shortName, type VoiceCategoryKey } from "../../common/voice.js";
import { cleanWord, expandedFrom, normaliseTerm } from "../../common/search.js";

// Selects and mappers shared by the public Voice routes. The rule "an anonymous post never shows its author" lives
// in toAuthor() and nowhere else: every card and thread goes through it.

/** Posts the public may read. Pending and rejected posts, and posts the community reported three times, are held back. */
export const PUBLIC_STATUS = ["ACTIVE", "RESOLVED", "CONVERTED"] as const;

const authorSelect = {
  select: {
    name: true,
    postcodeDistrict: true,
    voiceProfile: { select: { trusted: true } },
    badges: { where: { badge: "STUDENT" as const }, select: { badge: true } },
  },
} as const;

type AuthorRow = { name: string; postcodeDistrict: string; voiceProfile: { trusted: boolean } | null; badges: unknown[] };

export function toAuthor(a: AuthorRow, anonymous: boolean) {
  if (anonymous) return null;
  return { name: shortName(a.name), sector: a.postcodeDistrict, trusted: a.voiceProfile?.trusted ?? false, student: a.badges.length > 0 };
}

const topAnswer = {
  where: { hidden: false },
  orderBy: [{ verified: "desc" as const }, { createdAt: "asc" as const }],
  take: 1,
  select: { id: true, body: true, verified: true },
};

export const cardSelect = {
  ref: true, type: true, category: true, sector: true, title: true, body: true, anonymous: true, status: true, pinned: true, createdAt: true, bestAnswerId: true, viewCount: true, authorId: true,
  author: authorSelect,
  answers: topAnswer,
  _count: { select: { answers: { where: { hidden: false } }, signatures: true } },
} satisfies Prisma.VoicePostSelect;

export type CardRow = Prisma.VoicePostGetPayload<{ select: typeof cardSelect }>;

export function toCard(p: CardRow) {
  const top = p.answers[0];
  return {
    ref: p.ref,
    refLabel: refLabel(p.ref),
    type: p.type,
    category: p.category,
    sector: p.sector,
    title: p.title,
    excerpt: excerpt(p.body),
    anonymous: p.anonymous,
    status: p.status,
    pinned: p.pinned,
    createdAt: p.createdAt,
    views: p.viewCount,
    solved: !!p.bestAnswerId,
    author: toAuthor(p.author, p.anonymous),
    answerCount: p._count.answers,
    banners: bannersFor(`${p.title} ${p.body}`),
    topAnswer: top ? { body: excerpt(top.body, 200), verified: top.verified } : null,
  };
}

export function toPetition(p: CardRow & { closesAt: Date | null }) {
  const card = toCard(p);
  const count = p._count.signatures;
  const closed = !!p.closesAt && p.closesAt.getTime() < Date.now();
  return {
    ...card,
    scope: p.sector,
    closesAt: p.closesAt,
    daysRemaining: p.closesAt ? Math.max(0, Math.ceil((p.closesAt.getTime() - Date.now()) / 86_400_000)) : null,
    closed,
    ...petitionProgress(count),
  };
}

/** Adds the contributor badges to the author line. Badges come from Best Solutions; an anonymous post has no author, so no badges. */
export async function withBadges<T extends { ref: number; author: object | null }>(prisma: PrismaClient, rows: { ref: number; authorId: string; anonymous: boolean }[], cards: T[]) {
  const ids = [...new Set(rows.filter((r) => !r.anonymous).map((r) => r.authorId))];
  if (!ids.length) return cards;
  const [users, wins] = await Promise.all([
    prisma.userBadge.findMany({ where: { userId: { in: ids } }, select: { userId: true, badge: true } }),
    prisma.voiceAnswer.findMany({ where: { authorId: { in: ids }, post: { creditsAwarded: { gt: 0 } } }, select: { id: true, authorId: true, post: { select: { category: true, bestAnswerId: true } } } }),
  ]);
  const badges = new Map(ids.map((id) => {
    const bestByCategory: Partial<Record<VoiceCategoryKey, number>> = {};
    for (const w of wins) if (w.authorId === id && w.post.bestAnswerId === w.id) bestByCategory[w.post.category] = (bestByCategory[w.post.category] ?? 0) + 1;
    const has = (b: string) => users.some((u) => u.userId === id && u.badge === b);
    return [id, badgesFor({ studentVerified: has("STUDENT"), volunteer: has("VOLUNTEER"), bestByCategory, topRank: false })];
  }));
  const byRef = new Map(rows.map((r) => [r.ref, r.authorId]));
  return cards.map((c) => (c.author ? { ...c, author: { ...c.author, badges: badges.get(byRef.get(c.ref)!) ?? [] } } : c));
}

export const petitionSelect = { ...cardSelect, closesAt: true } satisfies Prisma.VoicePostSelect;

/** Search text with the admin synonym table (a Banglish or Bangla word also finds its English expansions). */
export async function searchWhere(prisma: PrismaClient, q: string): Promise<Prisma.VoicePostWhereInput | null> {
  const words = q.split(/\s+/).map(cleanWord).filter(Boolean).slice(0, 5);
  if (words.length === 0) return null;
  const hits = await expandedFrom(prisma, q);
  const has = (t: string): Prisma.VoicePostWhereInput => ({ OR: [{ title: { contains: t, mode: "insensitive" } }, { body: { contains: t, mode: "insensitive" } }] });
  const perWord = words.map((w) => {
    const hit = hits.find((h) => h.term === normaliseTerm(w));
    return { OR: [has(w), ...(hit ? hit.expansions.map(cleanWord).filter(Boolean).map(has) : [])] };
  });
  const phrase = hits.filter((h) => h.term.includes(" ")).flatMap((h) => h.expansions.map(cleanWord).filter(Boolean).map(has));
  return phrase.length ? { OR: [{ AND: perWord }, ...phrase] } : { AND: perWord };
}
