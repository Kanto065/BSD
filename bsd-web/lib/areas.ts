import { ALL_DISTRICTS } from "@/lib/search-filters";
import { localitySlug } from "@/lib/slug";

// Which postcode sector each area of lib/content.ts sits in, for the Area filter and the "SA2, Uplands" tags of the
// Marketplace, Housing and Portal. CLIENT-REVIEW: an area that crosses a border is listed under its main sector.
const AREAS: Record<string, string[]> = {
  SA1: ["Swansea City Centre", "Saint Thomas", "Maritime Quarter", "Hafod", "Winch Wen"],
  SA2: ["Uplands", "Sketty", "Brynmill", "Killay", "Dunvant"],
  SA3: ["Mumbles", "Gower"],
  SA4: ["Gorseinon", "Pontarddulais", "Loughor"],
  SA5: ["Manselton"],
  SA6: ["Morriston", "Plasmarl"],
  SA7: ["Enterprise Park"],
  SA8: ["Pontardawe", "Alltwen", "Rhos", "Trebanos"],
  SA9: ["Ystalyfera", "Ystradgynlais"],
  SA10: ["Skewen", "Crynant", "Seven Sisters"],
  SA11: ["Neath Town Centre", "Briton Ferry"],
  SA12: ["Aberavon"],
  SA13: ["Port Talbot", "Margam"],
  SA14: ["Cross Hands"],
  SA15: ["Llanelli"],
  SA16: ["Burry Port", "Pembrey"],
  SA17: ["Kidwelly", "Ferryside"],
  SA18: ["Ammanford", "Tycroes"],
  SA19: ["Llandeilo"],
  SA20: ["Llandovery"],
  SA31: ["Carmarthen Town"],
  SA33: ["Saint Clears", "Laugharne"],
  SA34: ["Whitland"],
};

export const AREA_OPTIONS = Object.values(AREAS).flat().map((a) => ({ value: localitySlug(a), label: a })).sort((a, b) => a.label.localeCompare(b.label));

/** "uplands" gives "SA2". Empty for anything that is not one of our areas. */
export const districtOfArea = (slug: string | undefined): string => (slug && Object.keys(AREAS).find((d) => AREAS[d]!.some((a) => localitySlug(a) === slug))) || "";

/** "SA2, Uplands". A sector with no named area is just the sector. */
export const districtLabel = (d: string): string => (AREAS[d] ? `${d}, ${AREAS[d]![0]}` : d);

/** A postcode sector from the address bar, or empty when it is not one we cover. */
export const cleanDistrict = (v: string | undefined): string => (v && ALL_DISTRICTS.includes(v.toUpperCase()) ? v.toUpperCase() : "");

export const mapsHref = (place: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
