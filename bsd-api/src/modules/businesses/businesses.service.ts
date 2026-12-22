import type { PrismaClient } from "@prisma/client";
import {
  filterConditions,
  listPublicBusinesses,
  publicBusinessDetailSelect,
  publicBusinessListSelect,
  publicWhere,
  areaLabel,
  toPublicDetail,
  toPublicListItem,
  type Filters,
} from "../../common/public.js";
import { cleanWord, expandedFrom } from "../../common/search.js";
import { publicCategory } from "../categories/categories.service.js";

export async function searchBusinesses(prisma: PrismaClient, f: Filters) {
  const page = await listPublicBusinesses(prisma, await filterConditions(prisma, f), f);
  // What the synonym table added, so the page can say so. An empty list for a search with no synonym.
  return { ...page, expandedFrom: f.q ? await expandedFrom(prisma, f.q) : [] };
}

/** Homepage "Featured & Verified": only Community Verified listings, most recently verified first. */
export async function featuredBusinesses(prisma: PrismaClient, opts: { limit: number; zone?: string }) {
  return listPublicBusinesses(
    prisma,
    [{ verificationStatus: "COMMUNITY_VERIFIED" }, ...(await filterConditions(prisma, { zone: opts.zone }))],
    { page: 1, pageSize: opts.limit },
    [{ verifiedAt: { sort: "desc", nulls: "last" } }, { name: "asc" }, { slug: "asc" }]
  );
}

/** A single public listing. Anything that is not APPROVED looks exactly like a listing that does not exist. */
export async function getPublicBusiness(prisma: PrismaClient, slug: string) {
  const row = await prisma.business.findFirst({ where: publicWhere({ slug }), select: { ...publicBusinessDetailSelect, id: true, parentId: true } });
  if (!row) return null;
  const main = row.parentId ?? row.id;
  const branches = await prisma.business.findMany({
    where: publicWhere({ AND: [{ OR: [{ id: main }, { parentId: main }] }, { id: { not: row.id } }] }),
    select: { slug: true, name: true, postcodeDistrict: true, localities: publicBusinessListSelect.localities },
    orderBy: { name: "asc" },
    take: 20,
  });
  // Same category first, then the same zone to fill the row. Branches are listed on their own, so they are left out.
  const skip = { slug: { notIn: [slug, ...branches.map((b) => b.slug)] } };
  const related = await listPublicBusinesses(prisma, [skip, { category: { slug: row.category.slug } }], { page: 1, pageSize: RELATED });
  if (related.items.length < RELATED) {
    const more = await listPublicBusinesses(prisma, [skip, { zone: { slug: row.zone.slug } }, { category: { slug: { not: row.category.slug } } }], { page: 1, pageSize: RELATED - related.items.length });
    related.items.push(...more.items);
  }
  return { ...toPublicDetail(row), branches: branches.map((b) => ({ slug: b.slug, name: b.name, area: areaLabel(b) })), related: related.items };
}

const RELATED = 4;

/** The dropdown under a search box: a few listings and categories for what has been typed so far. */
export async function suggest(prisma: PrismaClient, q: string) {
  const [rows, categories] = await Promise.all([
    prisma.business.findMany({
      where: publicWhere({ AND: await filterConditions(prisma, { q }) }),
      select: publicBusinessListSelect,
      orderBy: [{ verificationStatus: "desc" }, { name: "asc" }],
      take: 6,
    }),
    prisma.category.findMany({ where: { ...publicCategory, name: { contains: cleanWord(q), mode: "insensitive" } }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true }, take: 3 }),
  ]);
  return {
    businesses: rows.map(toPublicListItem).map((b) => ({ slug: b.slug, name: b.name, category: b.category, area: b.localities[0] && !b.areaLabel ? `${b.postcodeDistrict}, ${b.localities[0].name}` : (b.areaLabel ?? b.postcodeDistrict) })),
    categories,
  };
}
