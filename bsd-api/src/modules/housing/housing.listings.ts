import { randomBytes, randomUUID } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import { z } from "zod";
import { sanitizeText } from "../../common/sanitize.js";
import { checkCoverage } from "../../common/postcode.js";
import { slugify } from "../../common/slug.js";
import { ImageRejected } from "../../common/images.js";
import { MARKET_MAX_IMAGES, processMarketImage, type MarketImageResult } from "../../common/market-images.js";
import { publicUrl, type ObjectStorage } from "../../common/storage.js";
import { fieldRules, type FieldErrors } from "../businesses/businesses.submit.js";
import { femaleOnlyAllowed, HOUSING_FIRST_HELD, HOUSING_LISTING_DAYS, MAX_NEW_HOUSING_PER_DAY, rentPcm, rentPw, visibleBadges, watermarkText } from "../../common/housing.js";

// Housing listings: validation, saving and the one place that decides what the public may see.
//
// Privacy rule: NO public body ever carries a phone number or WhatsApp number. A COMMERCIAL listing releases its number
// through a 10 second cooldown route, a SECURE one only after the owner approves a contact request. The full postcode
// is present only when the owner allowed it (hideFullAddress false); the default is hidden.

const DAY = 24 * 60 * 60_000;

export class HousingError extends Error {
  constructor(public readonly status: number, public readonly fieldErrors: FieldErrors, message = "Please check the highlighted fields.") {
    super(message);
  }
}

const imageSelect = { select: { key: true, thumbKey: true, width: true, height: true }, orderBy: { sortOrder: "asc" } } as const;
const listSelect = {
  id: true, slug: true, title: true, kind: true, term: true, rentPence: true, rentPeriod: true, rentPcmPence: true, depositPence: true,
  billsIncluded: true, billsNote: true, councilTaxExempt: true, epcRating: true, femaleOnly: true, accessible: true, bedrooms: true, videoUrl: true,
  availableFrom: true, availableTo: true, postcode: true, postcodeDistrict: true, hideFullAddress: true, contactMode: true,
  bumpedAt: true, createdAt: true,
  badges: { select: { badge: true } },
  images: { ...imageSelect, take: 1 },
} satisfies Prisma.HousingListingSelect;
const detailSelect = { ...listSelect, description: true, status: true, images: imageSelect } satisfies Prisma.HousingListingSelect;
const mineSelect = { ...detailSelect, phone: true, whatsapp: true, removalReason: true, reportCount: true, expiresAt: true } satisfies Prisma.HousingListingSelect;

type Row = Prisma.HousingListingGetPayload<{ select: typeof listSelect }>;
type DetailRow = Prisma.HousingListingGetPayload<{ select: typeof detailSelect }>;
type MineRow = Prisma.HousingListingGetPayload<{ select: typeof mineSelect }>;

const img = (i: { key: string; thumbKey: string; width: number; height: number }) => ({ url: publicUrl(i.key), thumbUrl: publicUrl(i.thumbKey), width: i.width, height: i.height });

function place(r: { postcode: string; postcodeDistrict: string; hideFullAddress: boolean }) {
  return {
    postcodeDistrict: r.postcodeDistrict,
    postcode: r.hideFullAddress ? null : r.postcode,
    areaLabel: r.hideFullAddress ? `Location: ${r.postcodeDistrict}` : null,
  };
}

export function toListItem(r: Row) {
  return {
    id: r.id, slug: r.slug, title: r.title, kind: r.kind, term: r.term,
    rentPence: r.rentPence, rentPeriod: r.rentPeriod, rentPcmPence: r.rentPcmPence, rentPwPence: rentPw(r.rentPence, r.rentPeriod),
    depositPence: r.depositPence, billsIncluded: r.billsIncluded, billsNote: r.billsNote, councilTaxExempt: r.councilTaxExempt,
    epcRating: r.epcRating, femaleOnly: r.femaleOnly, accessible: r.accessible, bedrooms: r.bedrooms, videoUrl: r.videoUrl,
    availableFrom: r.availableFrom, availableTo: r.availableTo,
    ...place(r), hideFullAddress: r.hideFullAddress, contactMode: r.contactMode,
    badges: visibleBadges(r.badges.map((b) => b.badge)),
    bumpedAt: r.bumpedAt, createdAt: r.createdAt,
    image: r.images[0] ? img(r.images[0]) : null,
  };
}

export function toDetail(r: DetailRow) {
  const { image: _i, ...base } = toListItem(r);
  return { ...base, status: r.status, description: r.description, images: r.images.map(img) };
}

/** The owner sees their own full postcode and numbers, plus status and the removal reason. */
export function toMine(r: MineRow) {
  const { phone, whatsapp, removalReason, reportCount, expiresAt, postcode } = r;
  return { ...toDetail(r), phone, whatsapp, removalReason, reportCount, expiresAt, postcode };
}

export const SELECTS = { listSelect, detailSelect, mineSelect };

export function publicWhere(extra: Prisma.HousingListingWhereInput = {}, now = new Date()): Prisma.HousingListingWhereInput {
  return { AND: [{ expiresAt: { gt: now } }, { owner: { deletedAt: null } }, extra] };
}

// ---- validation ----

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);
const bool = z.string().optional().transform((v) => v?.trim().toLowerCase() === "true");
const optional = <T extends z.ZodTypeAny>(t: T) => t.optional().or(z.literal("")).transform((v) => (v === "" ? undefined : (v as z.infer<T> | undefined)));
const pounds = (max: number) =>
  z.string().trim().regex(/^\d{1,6}(\.\d{1,2})?$/, "Enter an amount in pounds, for example 450 or 103.80.")
    .transform((v) => Math.round(parseFloat(v) * 100)).refine((p) => p <= max * 100, `The amount can be at most ${max} pounds.`);
const date = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date format YYYY-MM-DD.").transform((v) => new Date(`${v}T00:00:00.000Z`)).refine((d) => !Number.isNaN(d.getTime()), "Enter a real date.");
export const KINDS = ["STUDENT_SUBLET", "ROOM_SHARE", "FAMILY_HOME", "WHOLE_PROPERTY"] as const;
export const EPC = ["A", "B", "C", "D", "E", "F", "G"] as const;

// A walkthrough stays on YouTube or Vimeo. Any other host is refused, so a listing cannot send people to a scam page.
export const videoUrl = z.string().trim().max(200).regex(/^https:\/\/((www\.|m\.)?youtube\.com\/(watch\?v=|shorts\/)|youtu\.be\/|(www\.)?vimeo\.com\/)[\w-]{5,}[\w?=&/.%-]*$/, "Use a YouTube or Vimeo link that starts with https.");

const createSchema = z.object({
  kind: z.enum(KINDS, { errorMap: () => ({ message: "Choose what you are offering." }) }),
  term: z.enum(["SHORT", "LONG"], { errorMap: () => ({ message: "Choose the length of the let." }) }),
  title: text(120),
  description: text(2000),
  rent: pounds(10_000),
  rentPeriod: z.enum(["PW", "PCM"], { errorMap: () => ({ message: "Choose per week or per month." }) }),
  deposit: optional(pounds(20_000)),
  billsIncluded: bool,
  billsNote: optional(text(200)),
  councilTaxExempt: bool,
  epcRating: z.union([z.enum(EPC), z.literal("")]).optional().transform((v) => (v === "" ? undefined : v)),
  femaleOnly: bool,
  accessible: bool,
  bedrooms: optional(z.string().trim().regex(/^\d{1,2}$/, "Enter a number of bedrooms.").transform(Number)),
  videoUrl: optional(videoUrl),
  availableFrom: optional(date),
  availableTo: optional(date),
  postcode: text(12).min(1, "Enter the postcode."),
  hideFullAddress: z.string().optional().transform((v) => (v === undefined || v === "" ? undefined : v.trim().toLowerCase() === "true")),
  contactMode: z.enum(["SECURE", "COMMERCIAL"]).optional().or(z.literal("")).transform((v) => v || "SECURE"),
  whatsapp: fieldRules.phone,
  phone: optional(fieldRules.phone),
  legalAcknowledged: z.string().optional().refine((v) => v?.trim().toLowerCase() === "true", { message: "Please tick this box to continue." }),
});

export const LEGAL_TEXT = "I agree that BayConnect is a neutral platform and holds no liability for tenancies, payments or the condition of the property."; // CLIENT-REVIEW: not in the master document

function zodErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const i of error.issues) {
    const k = String(i.path[0] ?? "form");
    if (!out[k]) out[k] = i.message === "Required" || i.message.startsWith("Expected") ? "This field is required." : i.message;
  }
  return out;
}

async function uniqueSlug(prisma: PrismaClient, title: string) {
  const base = slugify(title).slice(0, 60).replace(/-$/, "") || "listing";
  for (let i = 0; i < 5; i++) {
    const candidate = `${base}-${randomBytes(3).toString("hex")}`;
    if (!(await prisma.housingListing.findUnique({ where: { slug: candidate }, select: { id: true } }))) return candidate;
  }
  return `${base}-${randomUUID().slice(0, 8)}`;
}

export async function createListing(
  prisma: PrismaClient,
  storage: ObjectStorage | null,
  userId: string,
  raw: { fields: Record<string, string>; files: { filename: string; buffer: Buffer }[] }
) {
  const parsed = createSchema.safeParse(raw.fields);
  if (!parsed.success) throw new HousingError(400, zodErrors(parsed.error));
  const s = parsed.data;
  const errors: FieldErrors = {};

  const zones = await prisma.coverageZone.findMany({ select: { postcodeDistricts: true } });
  const coverage = checkCoverage(s.postcode, zones);
  if (!coverage.ok) errors.postcode = coverage.message;
  if (s.femaleOnly && !femaleOnlyAllowed(s.kind)) errors.femaleOnly = "Female only is allowed for a room share only.";
  if (s.availableFrom && s.availableTo && s.availableTo < s.availableFrom) errors.availableTo = "The end date must be after the start date.";
  const business = await prisma.business.findFirst({ where: { ownerUserId: userId, status: "APPROVED" }, select: { id: true } });
  if (s.contactMode === "COMMERCIAL" && !business) errors.contactMode = "Commercial contact is only for a verified business listing. Private rooms and sublets use Secure Mode.";

  const title = sanitizeText(s.title);
  const description = sanitizeText(s.description);
  if (title.length < 5) errors.title = "The title must be at least 5 characters.";
  if (description.length < 20) errors.description = "The description must be at least 20 characters.";
  if (s.rent < 100) errors.rent = "Enter the rent.";

  const mark = coverage.ok ? watermarkText(coverage.outward) : "";
  const processed: MarketImageResult[] = [];
  for (const f of raw.files.slice(0, MARKET_MAX_IMAGES)) {
    if (!coverage.ok) break;
    try {
      processed.push(await processMarketImage(f.buffer, mark));
    } catch (err) {
      if (!(err instanceof ImageRejected)) throw err;
      errors.images = `${f.filename || "An image"}: ${err.message}.`;
    }
  }
  if (processed.length && !storage) throw new HousingError(503, { images: "Image uploads are temporarily unavailable. Please post without images or try later." });
  if (Object.keys(errors).length) throw new HousingError(400, errors);
  if (!coverage.ok) throw new Error("unreachable");

  const now = new Date();
  if ((await prisma.housingListing.count({ where: { ownerUserId: userId, createdAt: { gte: new Date(now.getTime() - DAY) } } })) >= MAX_NEW_HOUSING_PER_DAY) {
    throw new HousingError(429, {}, `You can post up to ${MAX_NEW_HOUSING_PER_DAY} housing listings in 24 hours. Please try again later.`);
  }
  const earlier = await prisma.housingListing.count({ where: { ownerUserId: userId } });

  const folder = `housing/${randomUUID()}`;
  const stored: string[] = [];
  try {
    const rows: { key: string; thumbKey: string; width: number; height: number; sortOrder: number }[] = [];
    for (const [i, p] of processed.entries()) {
      const id = randomUUID();
      const key = `${folder}/${id}.webp`;
      const thumbKey = `${folder}/${id}-thumb.webp`;
      await storage!.put({ key, body: p.master, contentType: "image/webp" });
      stored.push(key);
      await storage!.put({ key: thumbKey, body: p.thumb, contentType: "image/webp" });
      stored.push(thumbKey);
      rows.push({ key, thumbKey, width: p.width, height: p.height, sortOrder: i });
    }
    const created = await prisma.housingListing.create({
      data: {
        slug: await uniqueSlug(prisma, title),
        ownerUserId: userId,
        kind: s.kind,
        term: s.term,
        title,
        description,
        rentPence: s.rent,
        rentPeriod: s.rentPeriod,
        rentPcmPence: rentPcm(s.rent, s.rentPeriod),
        depositPence: s.deposit ?? null,
        billsIncluded: s.billsIncluded,
        billsNote: s.billsIncluded && s.billsNote ? sanitizeText(s.billsNote) : null,
        councilTaxExempt: s.councilTaxExempt,
        epcRating: s.epcRating ?? null,
        femaleOnly: s.femaleOnly,
        accessible: s.accessible,
        bedrooms: s.bedrooms ?? null,
        videoUrl: s.videoUrl ?? null,
        availableFrom: s.availableFrom ?? null,
        availableTo: s.availableTo ?? null,
        postcode: coverage.postcode,
        postcodeDistrict: coverage.outward,
        hideFullAddress: s.hideFullAddress ?? true,
        contactMode: s.contactMode as "SECURE" | "COMMERCIAL",
        whatsapp: s.whatsapp,
        phone: s.phone ?? null,
        status: earlier < HOUSING_FIRST_HELD ? "PENDING" : "ACTIVE",
        expiresAt: new Date(now.getTime() + HOUSING_LISTING_DAYS * DAY),
        images: { create: rows },
      },
      select: mineSelect,
    });
    return toMine(created);
  } catch (err) {
    await Promise.allSettled(stored.map((k) => storage!.delete(k)));
    throw err;
  }
}

// ---- edit ----

// Strict: kind, term, postcode, status and photos cannot change here. Rent changes keep the monthly equivalent in step.
export const editSchema = z
  .object({
    title: text(120),
    description: text(2000),
    rent: z.number().min(1).max(10_000),
    rentPeriod: z.enum(["PW", "PCM"]),
    deposit: z.number().min(0).max(20_000).nullable(),
    billsIncluded: z.boolean(),
    billsNote: z.union([text(200), z.null()]),
    councilTaxExempt: z.boolean(),
    epcRating: z.enum(EPC).nullable(),
    accessible: z.boolean(),
    videoUrl: videoUrl.nullable(),
    hideFullAddress: z.boolean(),
    whatsapp: fieldRules.phone,
    phone: z.union([fieldRules.phone, z.literal(""), z.null()]),
  })
  .partial()
  .strict();

export async function editListing(prisma: PrismaClient, current: { id: string; rentPence: number; rentPeriod: "PW" | "PCM" }, body: z.infer<typeof editSchema>) {
  const errors: FieldErrors = {};
  const data: Prisma.HousingListingUncheckedUpdateInput = {};
  if (body.title !== undefined) {
    data.title = sanitizeText(body.title);
    if (data.title.length < 5) errors.title = "The title must be at least 5 characters.";
  }
  if (body.description !== undefined) {
    data.description = sanitizeText(body.description);
    if (data.description.length < 20) errors.description = "The description must be at least 20 characters.";
  }
  if (body.rent !== undefined || body.rentPeriod !== undefined) {
    const pence = body.rent !== undefined ? Math.round(body.rent * 100) : current.rentPence;
    const period = body.rentPeriod ?? current.rentPeriod;
    data.rentPence = pence;
    data.rentPeriod = period;
    data.rentPcmPence = rentPcm(pence, period);
  }
  if (body.deposit !== undefined) data.depositPence = body.deposit === null ? null : Math.round(body.deposit * 100);
  if (body.billsIncluded !== undefined) {
    data.billsIncluded = body.billsIncluded;
    if (!body.billsIncluded) data.billsNote = null;
  }
  if (body.billsNote !== undefined && body.billsIncluded !== false) data.billsNote = body.billsNote ? sanitizeText(body.billsNote) : null;
  if (body.councilTaxExempt !== undefined) data.councilTaxExempt = body.councilTaxExempt;
  if (body.epcRating !== undefined) data.epcRating = body.epcRating;
  if (body.videoUrl !== undefined) data.videoUrl = body.videoUrl;
  if (body.accessible !== undefined) data.accessible = body.accessible;
  if (body.hideFullAddress !== undefined) data.hideFullAddress = body.hideFullAddress;
  if (body.whatsapp !== undefined) data.whatsapp = body.whatsapp;
  if (body.phone !== undefined) data.phone = body.phone || null;
  if (Object.keys(errors).length) throw new HousingError(400, errors);
  return toMine(await prisma.housingListing.update({ where: { id: current.id }, data, select: mineSelect }));
}
