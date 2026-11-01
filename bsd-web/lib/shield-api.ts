import { apiCall } from "@/lib/member-api";

// Privacy Shield client (Master Document, Directory and Marketplace). Directory and Marketplace listings in
// Privacy First / Secure Mode show no raw phone or WhatsApp. Visitors send a secure message or a contact request,
// the owner approves or declines, and the number is released only after approval and a 10 second fraud wait.

export type ShieldTarget = "directory" | "market";
export type ShieldKind = "MESSAGE" | "CONTACT_REQUEST";
export type ShieldMsg = {
  id: string; kind: ShieldKind; body: string; status: "PENDING" | "APPROVED" | "DECLINED"; reply: string | null; createdAt: string;
  target: ShieldTarget; title: string; slug: string; from?: { name: string };
};

// CLIENT-REVIEW: the master says "Safety First: Never transfer deposits before physical viewing" for the chat window.
export const SHIELD_BANNER = "Safety First: Never transfer deposits before physical viewing.";
export const CONTACT_WAIT_SECONDS = 10;

const e = encodeURIComponent;
export const sendShield = (apiBase: string, target: ShieldTarget, slug: string, kind: ShieldKind, body: string) =>
  apiCall<{ ok: true; banner: string }>(apiBase, `shield/${target}/${e(slug)}/messages`, { method: "POST", body: { kind, body } });
export const shieldContactStart = (apiBase: string, id: string, token?: string) =>
  apiCall<{ ready: boolean; retryAfterSeconds?: number; token?: string; whatsapp?: string | null; phone?: string | null; draft?: string }>(apiBase, `shield/messages/${e(id)}/contact${token ? `?token=${e(token)}` : ""}`);
export const decideShield = (apiBase: string, id: string, body: { decision?: "approve" | "decline"; reply?: string }) =>
  apiCall<{ ok: true }>(apiBase, `shield/messages/${e(id)}/decide`, { method: "POST", body });

/** The kind label shown on a card. */
export const kindLabel = (k: ShieldKind) => (k === "CONTACT_REQUEST" ? "Contact request" : "Secure message");

export { whatsappUrl as waUrl } from "@/lib/housing-api";

// Onboarding field copy, verbatim from the master document (Directory section 5, step 4). Marketplace reuses it.
export const PRIVACY_MODE_LABEL_FIELD = "Select your preferred communication & privacy mode for public viewers:";
export const PRIVACY_MODE_A = "Commercial Verified Mode (Display my direct phone number, WhatsApp, and exact business address publicly - requires business verification check).";
export const PRIVACY_MODE_B = "Privacy First / Secure Mode (Recommended for home-based businesses & independent providers). Hides raw phone numbers. All inquiries will be handled via BayConnect Secure In-App Chat or Contact Request Gateway.";
export const PRIVACY_RULE_NOTE = "Home-based businesses, freelancers, and private sellers selecting Privacy First / Secure Mode will have raw phone numbers masked. Inquiry interactions will route through the BayConnect In-App Chat Relay.";
