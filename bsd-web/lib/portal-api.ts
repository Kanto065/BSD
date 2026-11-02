import { apiGet } from "@/lib/api";
import { apiCall } from "@/lib/member-api";
import type { Counters, Persona } from "@/lib/portal";

// Calls to the portal part of the API. The apiGet ones run on the server while rendering, the rest run in the browser.

export type ChecklistItem = { id: string; day: number; title: string; titleBn: string | null; detail: string | null };
export type GuideSummary = { slug: string; title: string; titleBn: string | null; summary: string; summaryBn: string | null; category: string; zoneSlug: string | null; tags: string[] };
export type Guide = GuideSummary & { body: string; bodyBn: string | null; createdAt: string; updatedAt: string };
export type GuidePage = { total: number; page: number; pageSize: number; items: GuideSummary[] };

export const getChecklist = () => apiGet<{ items: ChecklistItem[] }>("/portal/checklist", { revalidate: 60 });
export const getCounters = () => apiGet<Counters>("/portal/counters", { revalidate: 300 });
export const getGuide = (slug: string) => apiGet<Guide>(`/portal/guides/${encodeURIComponent(slug)}`);
export const getZones = () => apiGet<{ zones: { slug: string; name: string }[] }>("/zones", { revalidate: 3600 });

export const searchGuides = (base: string, p: { q: string; category: string; zone: string; page?: number }) => {
  const qs = new URLSearchParams();
  if (p.q) qs.set("q", p.q);
  if (p.category) qs.set("category", p.category);
  if (p.zone) qs.set("zone", p.zone);
  if (p.page && p.page > 1) qs.set("page", String(p.page));
  return apiCall<GuidePage>(base, `portal/guides?${qs}`);
};

export const savePersona = (base: string, persona: Persona | null) => apiCall(base, "auth/me/persona", { method: "PATCH", body: { persona } });
export const getProgress = (base: string) => apiCall<{ done: string[] }>(base, "portal/checklist/progress");
export const setProgress = (base: string, itemId: string, done: boolean) => apiCall(base, `portal/checklist/progress/${itemId}`, { method: "PUT", body: { done } });
export const getRef = (base: string, topic: string, label: string) => apiCall<{ ref: string; text: string }>(base, "portal/ref", { body: { topic, label } });
export const binLink = (base: string, postcode: string) => apiCall<{ postcode: string; council: string; url: string }>(base, `portal/bin-link?postcode=${encodeURIComponent(postcode)}`);
export const sendRequest = (base: string, kind: "mentor" | "pack", body: object) =>
  apiCall<{ id: string }>(base, kind === "mentor" ? "portal/mentor-requests" : "portal/welcome-pack-requests", { body });

export const sendExtraRequest = (base: string, body: object) => apiCall<{ id: string }>(base, "portal/extra-requests", { body });
