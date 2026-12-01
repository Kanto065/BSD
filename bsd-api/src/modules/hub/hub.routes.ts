import type { FastifyPluginAsync } from "fastify";
import type { Prisma, PrismaClient } from "@prisma/client";
import { z } from "zod";
import { badQuery, publicWhere as dirWhere } from "../../common/public.js";
import { cleanWord, expandedFrom, expansionClauses } from "../../common/search.js";
import { DISTRICT_CENTRES, districtsWithin } from "../../common/geo.js";
import { ADMIN_BADGES } from "../../common/housing.js";
import { publicWhere as marketWhere } from "../market/market.listings.js";
import { publicWhere as housingWhere } from "../housing/housing.listings.js";
import { liveWhere } from "../jobs/jobs.shared.js";
import { upcoming } from "../events/events.routes.js";
import { PUBLIC_STATUS } from "../voice/voice.shared.js";

// bayconnect.uk homepage and hub search (rev3). One public search across the modules, the My Area widget (same search
// with a postcode district and no text) and real counts for the Community Pulse strip. Every module query starts from
// that module's own public rule (approved, live, not expired, author not deleted), so nothing private can leak here.

export const SEARCH_MODULES = ["directory", "pass", "market", "housing", "jobs", "events", "guides", "voice", "resources", "volunteer", "travel"] as const;
export type SearchModule = (typeof SEARCH_MODULES)[number];

const bool = z.enum(["1", "true"]).optional().transform((v) => !!v);
const searchQuery = z.object({
  q: z.string().trim().max(100).optional(),
  modules: z.string().trim().max(200).optional(),
  zone: z.string().trim().toLowerCase().regex(/^zone-[1-3]$/).optional(),
  district: z.string().trim().toUpperCase().regex(/^SA\d{1,2}$/).optional(),
  area: z.string().trim().max(60).optional(),
  // Near Me: the browser turns the GPS point into its nearest district, so only a district ever reaches a URL or this API.
  near: z.string().trim().toUpperCase().regex(/^SA\d{1,2}$/).optional(),
  miles: z.enum(["1", "5", "10"]).default("5").transform(Number),
  verified: bool,
  free: bool,
  student: bool,
  limit: z.coerce.number().int().min(1).max(20).default(5),
});
type Query = z.infer<typeof searchQuery>;

export type Hit = { module: SearchModule; id: string; title: string; line: string; district: string | null; when?: Date; verified?: boolean };

const POOL = 40; // rows read per module before ranking by how many search words they contain

/** Search words plus what the admin synonym table adds for them (Banglish and Bangla map to English). */
export async function searchTerms(prisma: PrismaClient, q: string | undefined): Promise<{ terms: string[]; expanded: { term: string; expansions: string[] }[] }> {
  if (!q) return { terms: [], expanded: [] };
  const words = q.split(/\s+/).map((w) => cleanWord(w).toLowerCase()).filter((w) => w.length >= 2).slice(0, 6);
  const expanded = await expandedFrom(prisma, q);
  const extra = expanded.flatMap((h) => h.expansions.map((e) => cleanWord(e).toLowerCase().trim())).filter((e) => e.length >= 2);
  return { terms: [...new Set([...words, ...extra])], expanded };
}

/** Rows that contain more of the words come first; ties keep the module's own order (newest or soonest). */
export function rank<T>(rows: T[], terms: string[], text: (r: T) => string): T[] {
  if (!terms.length) return rows;
  return rows
    .map((r, i) => ({ r, i, s: terms.filter((t) => text(r).toLowerCase().includes(t)).length }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.r);
}

const ci = (t: string) => ({ contains: t, mode: "insensitive" as const });
const pounds = (p: number | null) => (p == null ? "" : `£${(p / 100).toFixed(p % 100 ? 2 : 0)}`);

async function districtFilter(prisma: PrismaClient, f: Query): Promise<string[] | null> {
  let set: string[] | null = null;
  const narrow = (d: string[]) => (set = set ? set.filter((x) => d.includes(x)) : d);
  if (f.zone) narrow((await prisma.coverageZone.findUnique({ where: { slug: f.zone }, select: { postcodeDistricts: true } }))?.postcodeDistricts ?? []);
  if (f.district) narrow([f.district]);
  const c = f.near ? DISTRICT_CENTRES[f.near] : undefined;
  if (f.near) narrow(c ? districtsWithin(c[0], c[1], f.miles) : [f.near]);
  return set;
}

export async function hubSearch(prisma: PrismaClient, f: Query) {
  const wanted = f.modules ? SEARCH_MODULES.filter((m) => f.modules!.split(",").includes(m)) : [...SEARCH_MODULES];
  const { terms, expanded } = await searchTerms(prisma, f.q);
  if (f.q && !terms.length) return { groups: [], expanded };
  const districts = await districtFilter(prisma, f);
  const now = new Date();
  const take = terms.length ? POOL : f.limit;
  const inD = districts ? { in: districts } : undefined;
  const any = <T>(fields: (t: string) => T[]) => (terms.length ? [{ OR: terms.flatMap(fields) }] : []);
  // "Verified Only" and "Free Listings" keep only the modules where the flag means something.
  const verifiedApplies: SearchModule[] = ["directory", "pass", "housing", "jobs"];
  const freeApplies: SearchModule[] = ["market", "events"];
  const run = wanted.filter((m) => (!f.verified || verifiedApplies.includes(m)) && (!f.free || freeApplies.includes(m)));
  // ponytail: Area (a locality name such as Sketty) only narrows the directory, the one module that stores localities.

  const jobs: Record<SearchModule, () => Promise<Hit[]>> = {
    async directory() {
      const and: Prisma.BusinessWhereInput[] = [];
      if (terms.length) and.push({ OR: await expansionClauses(prisma, { expansions: terms, categoryId: null }) });
      if (inD) and.push({ postcodeDistrict: inD });
      if (f.area) and.push({ localities: { some: { locality: { name: { equals: f.area, mode: "insensitive" } } } } });
      if (f.verified) and.push({ verificationStatus: "COMMUNITY_VERIFIED" });
      const rows = await prisma.business.findMany({
        where: dirWhere({ AND: and }), take, orderBy: [{ verificationStatus: "desc" }, { submittedAt: "desc" }],
        select: { slug: true, name: true, description: true, postcodeDistrict: true, verificationStatus: true, category: { select: { name: true } } },
      });
      return rank(rows, terms, (r) => `${r.name} ${r.description} ${r.category.name}`).map((r) => ({
        module: "directory", id: r.slug, title: r.name, line: r.category.name, district: r.postcodeDistrict, verified: r.verificationStatus === "COMMUNITY_VERIFIED",
      }));
    },
    async pass() {
      const and: Prisma.BusinessWhereInput[] = [{ privilegeOffer: { is: { status: "ACTIVE" } } }, ...any((t) => [{ name: ci(t) }, { privilegeOffer: { is: { title: ci(t) } } }])];
      if (inD) and.push({ postcodeDistrict: inD });
      if (f.verified) and.push({ verificationStatus: "COMMUNITY_VERIFIED" });
      const rows = await prisma.business.findMany({
        where: dirWhere({ AND: and }), take, orderBy: { submittedAt: "desc" },
        select: { slug: true, name: true, postcodeDistrict: true, privilegeOffer: { select: { title: true } } },
      });
      return rank(rows, terms, (r) => `${r.name} ${r.privilegeOffer?.title}`).map((r) => ({ module: "pass", id: r.slug, title: r.name, line: r.privilegeOffer?.title ?? "", district: r.postcodeDistrict }));
    },
    async market() {
      const and: Prisma.MarketListingWhereInput[] = [{ status: "ACTIVE" }, ...any((t) => [{ title: ci(t) }, { description: ci(t) }])];
      if (inD) and.push({ postcodeDistrict: inD });
      if (f.free) and.push({ kind: "GIVEAWAY" });
      const rows = await prisma.marketListing.findMany({ where: marketWhere({ AND: and }, now), take, orderBy: { bumpedAt: "desc" }, select: { slug: true, title: true, description: true, kind: true, pricePence: true, postcodeDistrict: true } });
      return rank(rows, terms, (r) => `${r.title} ${r.description}`).map((r) => ({
        module: "market", id: r.slug, title: r.title, line: r.kind === "GIVEAWAY" ? "Free" : pounds(r.pricePence), district: r.postcodeDistrict,
      }));
    },
    async housing() {
      const and: Prisma.HousingListingWhereInput[] = [{ status: "ACTIVE" }, ...any((t) => [{ title: ci(t) }, { description: ci(t) }])];
      if (inD) and.push({ postcodeDistrict: inD });
      if (f.verified) and.push({ badges: { some: { badge: { in: [...ADMIN_BADGES] } } } });
      const rows = await prisma.housingListing.findMany({
        where: housingWhere({ AND: and }, now), take, orderBy: { bumpedAt: "desc" },
        select: { slug: true, title: true, description: true, rentPcmPence: true, postcodeDistrict: true, badges: { select: { badge: true } } },
      });
      return rank(rows, terms, (r) => `${r.title} ${r.description}`).map((r) => ({
        module: "housing", id: r.slug, title: r.title, line: `${pounds(r.rentPcmPence)} pcm`, district: r.postcodeDistrict,
        verified: r.badges.some((b) => (ADMIN_BADGES as readonly string[]).includes(b.badge)),
      }));
    },
    async jobs() {
      const and: Prisma.JobWhereInput[] = [liveWhere(now), ...any((t) => [{ title: ci(t) }, { description: ci(t) }, { employer: { businessName: ci(t) } }])];
      if (inD) and.push({ postcodeDistrict: inD });
      if (f.verified) and.push({ employer: { badge: { not: "NONE" } } });
      if (f.student) and.push({ visaSafe: true });
      const rows = await prisma.job.findMany({
        where: { AND: and }, take, orderBy: { createdAt: "desc" },
        select: { id: true, title: true, description: true, postcodeDistrict: true, employer: { select: { businessName: true, badge: true } } },
      });
      return rank(rows, terms, (r) => `${r.title} ${r.description} ${r.employer.businessName}`).map((r) => ({
        module: "jobs", id: r.id, title: r.title, line: r.employer.businessName, district: r.postcodeDistrict, verified: r.employer.badge !== "NONE",
      }));
    },
    async events() {
      const and: Prisma.EventWhereInput[] = [upcoming(now), ...any((t) => [{ title: ci(t) }, { venueName: ci(t) }, { description: ci(t) }])];
      if (inD) and.push({ postcodeDistrict: inD });
      if (f.free) and.push({ ticketTypes: { none: { pricePence: { gt: 0 } } } });
      const rows = await prisma.event.findMany({ where: { AND: and }, take, orderBy: { startsAt: "asc" }, select: { ref: true, title: true, description: true, venueName: true, postcodeDistrict: true, startsAt: true } });
      return rank(rows, terms, (r) => `${r.title} ${r.venueName} ${r.description}`).map((r) => ({
        module: "events", id: r.ref, title: r.title, line: r.venueName, district: r.postcodeDistrict, when: r.startsAt,
      }));
    },
    async guides() {
      // Guides are written for every zone unless an admin tied one to a zone, so a district filter keeps the general ones.
      const zoneSlugs = districts ? (await prisma.coverageZone.findMany({ where: { postcodeDistricts: { hasSome: districts } }, select: { slug: true } })).map((z) => z.slug) : null;
      const rows = await prisma.guideArticle.findMany({
        where: {
          AND: [{ published: true }, ...(zoneSlugs ? [{ OR: [{ zoneSlug: null }, { zoneSlug: { in: zoneSlugs } }] }] : []),
            ...any((t): Prisma.GuideArticleWhereInput[] => [{ title: ci(t) }, { summary: ci(t) }, { body: ci(t) }, { titleBn: ci(t) }, { tags: { has: t } }])],
        },
        take, orderBy: { updatedAt: "desc" }, select: { slug: true, title: true, summary: true, tags: true },
      });
      return rank(rows, terms, (r) => `${r.title} ${r.summary} ${r.tags.join(" ")}`).map((r) => ({ module: "guides", id: r.slug, title: r.title, line: r.summary, district: null }));
    },
    async voice() {
      const and: Prisma.VoicePostWhereInput[] = [{ status: { in: [...PUBLIC_STATUS] }, type: { not: "PETITION" } }, ...any((t) => [{ title: ci(t) }, { body: ci(t) }])];
      if (inD) and.push({ sector: inD });
      const rows = await prisma.voicePost.findMany({
        where: { AND: and }, take,
        // With no search text this is the Trending Discussions card: most answered first.
        orderBy: terms.length ? { createdAt: "desc" } : [{ answers: { _count: "desc" } }, { createdAt: "desc" }],
        select: { ref: true, title: true, body: true, category: true, sector: true },
      });
      return rank(rows, terms, (r) => `${r.title} ${r.body}`).map((r) => ({ module: "voice", id: String(r.ref), title: r.title, line: r.category, district: r.sector }));
    },
    async resources() {
      const rows = await prisma.resourceItem.findMany({
        where: { AND: [{ published: true }, ...any((t): Prisma.ResourceItemWhereInput[] => [{ title: ci(t) }, { summary: ci(t) }])] },
        take, orderBy: { createdAt: "desc" }, select: { slug: true, title: true, summary: true },
      });
      return rank(rows, terms, (r) => `${r.title} ${r.summary}`).map((r) => ({ module: "resources", id: r.slug, title: r.title, line: r.summary, district: null }));
    },
    async volunteer() {
      const and: Prisma.VolOpportunityWhereInput[] = [{ open: true }, ...any((t) => [{ title: ci(t) }, { task: ci(t) }, { organisation: ci(t) }])];
      if (inD) and.push({ zone: inD });
      const rows = await prisma.volOpportunity.findMany({ where: { AND: and }, take, orderBy: { createdAt: "desc" }, select: { id: true, title: true, task: true, organisation: true, zone: true } });
      return rank(rows, terms, (r) => `${r.title} ${r.task} ${r.organisation}`).map((r) => ({ module: "volunteer", id: r.id, title: r.title, line: r.organisation, district: r.zone }));
    },
    async travel() {
      if (districts) return []; // timetable routes are not tied to a postcode
      const rows = await prisma.transitRoute.findMany({
        where: { AND: [{ active: true }, ...any((t): Prisma.TransitRouteWhereInput[] => [{ origin: ci(t) }, { destination: ci(t) }, { operator: ci(t) }, { service: ci(t) }])] },
        take, orderBy: { sortOrder: "asc" }, select: { id: true, origin: true, destination: true, operator: true, service: true },
      });
      return rank(rows, terms, (r) => `${r.origin} ${r.destination} ${r.operator} ${r.service}`).map((r) => ({
        module: "travel", id: r.id, title: `${r.origin} to ${r.destination}`, line: `${r.operator} ${r.service}`, district: null,
      }));
    },
  };

  const results = await Promise.all(run.map((m) => jobs[m]()));
  const groups = run.map((module, i) => ({ module, items: results[i]!.slice(0, f.limit) })).filter((g) => g.items.length > 0);
  return { groups, expanded };
}

// Community Pulse counts. Real rows only, cached for five minutes so the homepage never hammers the database.
let statsCache: { at: number; value: Record<string, number> } | null = null;
const STATS_TTL_MS = 5 * 60_000;

export async function hubStats(prisma: PrismaClient, nowMs = Date.now()) {
  if (statsCache && nowMs - statsCache.at < STATS_TTL_MS) return statsCache.value;
  const now = new Date(nowMs);
  const [businesses, members, passHolders, housing, jobs, minutes, carePacks] = await Promise.all([
    prisma.business.count({ where: dirWhere() }),
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.privilegeCard.count({ where: { status: "ACTIVE", user: { deletedAt: null } } }),
    prisma.housingListing.count({ where: housingWhere({ status: "ACTIVE" }, now) }),
    prisma.job.count({ where: liveWhere(now) }),
    prisma.volLog.aggregate({ where: { status: "APPROVED" }, _sum: { minutes: true } }),
    prisma.careRequest.count({ where: { status: "DELIVERED" } }),
  ]);
  const value = { businesses, members, passHolders, housing, jobs, volunteerHours: Math.floor((minutes._sum.minutes ?? 0) / 60), carePacks };
  statsCache = { at: nowMs, value };
  return value;
}
export const clearStatsCache = () => (statsCache = null);

const hubRoutes: FastifyPluginAsync = async (app) => {
  // The search text is never stored or logged (the request logger drops query strings). Debounced suggest calls share this limit.
  app.get("/search", { config: { rateLimit: { max: 60, timeWindow: "1 minute" } } }, async (req, reply) => {
    const q = searchQuery.safeParse(req.query);
    if (!q.success) return reply.code(400).send(badQuery(q.error));
    return reply.header("cache-control", "no-store").send(await hubSearch(app.prisma, q.data));
  });

  app.get("/stats", async (_req, reply) => reply.header("cache-control", "public, max-age=300").send(await hubStats(app.prisma)));
};

export default hubRoutes;
