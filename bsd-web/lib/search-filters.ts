import { ZONES, type Zone } from "@/lib/content";
import { LANGUAGE_OPTIONS } from "@/lib/directory-actions";
import { localitySlug } from "@/lib/slug";

// The filters of the search page (Directory document sections 2, 4.B and 9). Everything lives in the page address, so a
// filtered list can be shared and the back button works. Unknown values are dropped, never sent to the API.

export const PAYMENT_OPTIONS = ["Cash", "Card", "Contactless", "Bank Transfer"] as const;
export const AMENITY_OPTIONS = ["Wheelchair Accessible", "Parking", "Free Wi-Fi", "Baby Changing", "Prayer Space"] as const;
export const SORT_OPTIONS = [
  { value: "", label: "Recommended (Trust Badges First)" },
  { value: "newest", label: "Newly Listed" },
  { value: "az", label: "Alphabetical" },
] as const;
export const OFFER_OPTIONS = [
  { value: "1", label: "Privilege Offers" },
  { value: "student", label: "Student Exclusive" },
] as const;
export const ALL_DISTRICTS = ZONES.flatMap((z) => z.districts);
export const zoneOfDistrict = (d: string): Zone | undefined => ZONES.find((z) => z.districts.includes(d));

const KEYS = ["q", "zone", "category", "district", "locality", "lang", "payment", "offer", "open", "verified", "sort"] as const;
export type SearchFilters = Record<(typeof KEYS)[number], string>;
type Raw = Record<string, string | string[] | undefined>;

const in_ = (list: readonly string[]) => (v: string) => (list.includes(v) ? v : "");
const CLEAN: Record<keyof SearchFilters, (v: string) => string> = {
  q: (v) => v,
  zone: in_(ZONES.map((z) => z.slug)),
  category: (v) => (/^[a-z0-9-]{1,80}$/.test(v) ? v : ""),
  district: (v) => in_(ALL_DISTRICTS)(v.toUpperCase()),
  locality: in_(ZONES.flatMap((z) => z.localities.map(localitySlug))),
  lang: in_(LANGUAGE_OPTIONS),
  payment: in_(PAYMENT_OPTIONS),
  offer: in_(["1", "student"]),
  open: in_(["1"]),
  verified: in_(["1"]),
  sort: in_(["newest", "az"]),
};

export function readFilters(sp: Raw): SearchFilters {
  const out = {} as SearchFilters;
  for (const k of KEYS) {
    const v = sp[k];
    out[k] = CLEAN[k]((Array.isArray(v) ? v[0] : v)?.trim().slice(0, 100) ?? "");
  }
  return out;
}

/** "a=1&b=2" with the empty filters left out. */
export function filterQuery(f: Partial<SearchFilters>, extra: Record<string, string> = {}): string {
  const qs = new URLSearchParams();
  for (const k of KEYS) if (f[k]) qs.set(k, f[k]!);
  for (const [k, v] of Object.entries(extra)) if (v) qs.set(k, v);
  return qs.toString();
}
export const searchHref = (f: Partial<SearchFilters>, page = 1) => {
  const s = filterQuery(f, page > 1 ? { page: String(page) } : {});
  return s ? `/search?${s}` : "/search";
};

/** The next wider area when nothing was found: postcode or neighbourhood, then its zone, then everywhere. Null when already wide. */
export function broaden(f: SearchFilters): SearchFilters | null {
  if (f.district || f.locality) {
    const zone = f.zone || zoneOfDistrict(f.district)?.slug || ZONES.find((z) => z.localities.some((l) => localitySlug(l) === f.locality))?.slug || "";
    return { ...f, district: "", locality: "", zone };
  }
  return f.zone ? { ...f, zone: "" } : null;
}

/** Where the results are, for the sentence above them: "SA1", "Uplands", "Greater Swansea & Gower (SA1–SA7)" or South Wales. */
export function areaName(f: SearchFilters): string {
  if (f.district) return f.district;
  const loc = f.locality && ZONES.flatMap((z) => z.localities).find((l) => localitySlug(l) === f.locality);
  if (loc) return loc;
  const z = ZONES.find((x) => x.slug === f.zone);
  return z ? `${z.name} (${z.postcodeLabel})` : "South Wales";
}

/** "Showing 24 Listings in Greater Swansea & Gower (SA1–SA7)". Verified is said only when the Trust Badge filter is on. */
export const countLine = (n: number, f: SearchFilters) => `Showing ${n} ${f.verified ? "Verified " : ""}${n === 1 ? "Listing" : "Listings"} in ${areaName(f)}`;
