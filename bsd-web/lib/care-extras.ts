// Community Care extras (MOD-013): gratitude wall, sponsorship packs and the volunteer delivery ticket. Client wording from the master document.

export type GratitudeItem = { id: string; message: string; badge: string | null; packageName: string | null };
export type PackView = { id: string; title: string; category: string; pricePence: number; target: number; funded: number };
export type CareJobView = {
  id: string; ticket: string; status: string; category: string; householdSize: string; dietary: string[]; zone: string; area: string; contact: string | null; recipient: string;
  windowStart: string | null; windowEnd: string | null; deliveredAt: string | null; hasProof: boolean; pin: { lat: number; lng: number } | null;
};

export const GRATITUDE = {
  title: "Community Gratitude & Words of Hope",
  sub: "Real stories of warmth, dignity, and neighborly care shared anonymously by South Wales residents.",
  badge: "100% Anonymous | Zero Identity Exposure | GDPR Compliant Verification",
  cta: "Received a package? Leave an anonymous thank you note",
  thanks: "Thank you. A BayConnect lead will read your note before it appears. It stays anonymous.",
  formNote: "Your note is not linked to your request. A lead checks it for names or numbers before it is shown.",
} as const;

const LABELS: Record<string, string> = {
  RAMADAN_IFTAR: "Ramadan Iftar & Grocery Pack", EID_FESTIVITY: "Eid Festivity Share (Hadiya)", STUDENT_EXAM: "Student Exam & Energy Kit",
  WINTER_WARMTH: "Winter Warmth Pack", NEWCOMER_KITCHEN: "Newcomer Welcome Kitchen Kit", FAMILY_SCHOOL: "Family & Back-to-School Stationery",
};
export const categoryLabel = (c: string) => LABELS[c] ?? c;
