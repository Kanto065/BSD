import { seedResourcesTravel } from "./seed-r3.js";
import { PrismaClient, type Prisma } from "@prisma/client";
import bcrypt from "bcrypt";
import {
  CATEGORIES,
  ZONES,
  localitySlug,
  subcategorySlug,
} from "./seed-data.js";
import { seedSynonyms } from "./seed-synonyms.js";

// Idempotent v2 seed: categories and subcategories, the 3 coverage zones with their postcode districts,
// all localities, and the initial super admin. It reconciles as well as upserting, so rows left over from
// the v1 taxonomy are removed. It refuses (and rolls everything back) if a retired row still has listings
// attached, because that needs a human decision, not a guess.

type Tx = Prisma.TransactionClient;

// Categories are managed in the admin panel once the site is set up. The approved list is written only into an empty
// database, or when SEED_TAXONOMY=reset is set on purpose. Otherwise the seed only fills in missing icons, so running it
// again can never undo an admin's changes.
async function seedCategories(tx: Tx) {
  const existing = await tx.category.count();
  if (existing > 0 && process.env.SEED_TAXONOMY !== "reset") {
    for (const cat of CATEGORIES) {
      if (cat.icon) await tx.category.updateMany({ where: { slug: cat.slug, icon: null }, data: { icon: cat.icon } });
    }
    console.log("categories already set up: kept as they are (missing icons filled in)");
    return;
  }
  await resetCategories(tx);
}

// A live database is moved to the 24 category directory by migration 14_category_service_tags, which keeps listings
// attached. This reset only writes the approved list into an empty database, or on purpose with SEED_TAXONOMY=reset.
async function resetCategories(tx: Tx) {
  // 1. Upsert the approved categories and subcategories. A category is matched by slug, so an existing row is renamed in
  // place and its listings keep their link.
  for (const [index, cat] of CATEGORIES.entries()) {
    const fields = {
      name: cat.name,
      icon: cat.icon ?? null,
      sortOrder: index,
      requiresOwnerName: cat.requiresOwnerName ?? false,
      serviceTags: cat.serviceTags,
      staged: cat.staged ?? false,
    };
    const category = await tx.category.upsert({
      where: { slug: cat.slug },
      update: fields,
      create: { ...fields, slug: cat.slug },
    });
    // New subcategories start in the seed's order. Existing ones keep whatever order an admin has set.
    for (const [subIndex, sub] of cat.subcategories.entries()) {
      await tx.subcategory.upsert({
        where: { categoryId_name: { categoryId: category.id, name: sub } },
        update: { slug: subcategorySlug(cat.name, sub) },
        create: { name: sub, slug: subcategorySlug(cat.name, sub), categoryId: category.id, sortOrder: subIndex },
      });
    }
  }

  // 2. Remove anything that is no longer in the approved set, but only if nothing points at it.
  const approved = new Map(CATEGORIES.map((c) => [c.name, new Set(c.subcategories)]));
  const categories = await tx.category.findMany({
    include: { subcategories: { include: { _count: { select: { businesses: true } } } }, _count: { select: { businesses: true } } },
  });
  for (const category of categories) {
    const keep = approved.get(category.name);
    if (!keep) {
      if (category._count.businesses > 0) {
        throw new Error(
          `Retired category "${category.name}" still has ${category._count.businesses} listing(s). Move them to an approved category first.`
        );
      }
      for (const sub of category.subcategories) {
        if (sub._count.businesses > 0) {
          throw new Error(`Subcategory "${sub.name}" of retired category "${category.name}" still has listings.`);
        }
      }
      await tx.subcategory.deleteMany({ where: { categoryId: category.id } });
      await tx.category.delete({ where: { id: category.id } });
      console.log(`removed retired category "${category.name}"`);
      continue;
    }
    for (const sub of category.subcategories) {
      if (keep.has(sub.name)) continue;
      if (sub._count.businesses > 0) {
        throw new Error(
          `Retired subcategory "${sub.name}" of "${category.name}" still has ${sub._count.businesses} listing(s). Re-file them first.`
        );
      }
      await tx.subcategory.delete({ where: { id: sub.id } });
      console.log(`removed retired subcategory "${sub.name}" of "${category.name}"`);
    }
  }
}

async function seedZones(tx: Tx) {
  for (const [index, zone] of ZONES.entries()) {
    const row = await tx.coverageZone.upsert({
      where: { slug: zone.slug },
      update: { name: zone.name, postcodeDistricts: zone.postcodeDistricts, sortOrder: index },
      create: { slug: zone.slug, name: zone.name, postcodeDistricts: zone.postcodeDistricts, sortOrder: index },
    });
    for (const name of zone.localities) {
      await tx.locality.upsert({
        where: { zoneId_name: { zoneId: row.id, name } },
        update: { slug: localitySlug(name) },
        create: { name, slug: localitySlug(name), zoneId: row.id },
      });
    }
  }

  // Remove localities and zones that are no longer approved, only if nothing points at them.
  const approvedLocalities = new Map(ZONES.map((z) => [z.slug, new Set(z.localities)]));
  const zones = await tx.coverageZone.findMany({
    include: { localities: { include: { _count: { select: { businesses: true } } } }, _count: { select: { businesses: true, servedBy: true } } },
  });
  for (const zone of zones) {
    const keep = approvedLocalities.get(zone.slug);
    if (!keep) {
      if (zone._count.businesses > 0 || zone._count.servedBy > 0) {
        throw new Error(`Retired zone "${zone.name}" is still used by listings.`);
      }
      await tx.locality.deleteMany({ where: { zoneId: zone.id } });
      await tx.coverageZone.delete({ where: { id: zone.id } });
      continue;
    }
    for (const loc of zone.localities) {
      if (keep.has(loc.name)) continue;
      if (loc._count.businesses > 0) throw new Error(`Retired locality "${loc.name}" is still used by listings.`);
      await tx.locality.delete({ where: { id: loc.id } });
      console.log(`removed retired locality "${loc.name}"`);
    }
  }
}

async function seedAdmin(tx: Tx) {
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    console.warn("SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set, skipping initial admin user creation.");
    return;
  }
  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await tx.adminUser.upsert({
    where: { email: adminEmail },
    update: {},
    create: { name: "BSD Super Admin", email: adminEmail, passwordHash, role: "SUPER_ADMIN" },
  });
}

// Care warm hubs from the client document (section 5). Created once, never overwritten, so admin edits stay.
const WARM_HUBS = [
  { name: "SASS (Swansea Asylum Seekers Support)", location: "St Mark's Church, Uplands", district: "SA2", services: "Open drop-in, hot drinks, friendly advice and community support." },
  { name: "EYST (Ethnic Youth Support Team)", location: "Bryn Y Mor Rd", district: "SA1", services: "BAME family and youth advice, legal signposting and advocacy." },
  { name: "Manselton Community Drop-In", location: "Manselton Area", district: "SA5", services: "Local warm space, free tea and coffee, and neighbourly connection." },
  { name: "Dyfatty Junction Community Spaces", location: "Units 106-109 Dyfatty", district: "SA1", services: "Community Kitchen (Unit 106), Connect Zone (Unit 107) and Pop-up Support (Unit 108)." },
];

async function seedWarmHubs(tx: Tx) {
  for (const [i, h] of WARM_HUBS.entries()) await tx.warmHub.upsert({ where: { name: h.name }, update: {}, create: { ...h, sortOrder: i } });
}

export async function runSeed(prisma: PrismaClient) {
  // One transaction, so a failed reconcile leaves the database exactly as it was.
  await prisma.$transaction(
    async (tx) => {
      await seedCategories(tx);
      await seedZones(tx);
      await seedWarmHubs(tx);
      await seedResourcesTravel(tx);
      await seedAdmin(tx);
    },
    { timeout: 120_000, maxWait: 30_000 }
  );
  // Outside the transaction: the starter synonyms are optional and only fill an empty table.
  const synonyms = await seedSynonyms(prisma);
  if (synonyms > 0) console.log(`search synonyms: ${synonyms} starter rows added (draft, edit them in the admin screen)`);
  console.log("Seed complete.");
}

// Run directly (tsx prisma/seed.ts or `prisma db seed`), but stay importable for tests.
const invokedDirectly = process.argv[1] && /seed\.(ts|js)$/.test(process.argv[1]);
if (invokedDirectly) {
  const prisma = new PrismaClient();
  runSeed(prisma)
    .catch((err) => {
      console.error(err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
