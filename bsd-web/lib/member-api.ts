import { ApiError } from "@/lib/admin-session";

// Calls to the shared member login in the API. The session is an httpOnly cookie, so every call sends credentials.

export type Member = {
  id: string;
  name: string;
  email: string;
  postcode: string;
  phone: string | null;
  accountType: "GENERAL" | "STUDENT";
  persona?: "STUDENT" | "NEWCOMER" | "FAMILY" | null;
  /** Hub homepage welcome card (migration 38). done is true once answered or skipped. */
  onboarding?: { role: "STUDENT" | "NEWCOMER" | "RESIDENT" | null; sector: string | null; need: "HOUSING" | "JOBS" | "DEALS" | "SETTLEMENT" | null; done: boolean };
  /** True only after the BSD team has checked a student document. The account type alone is a claim. */
  studentVerified: boolean;
  listingCount: number;
  modules: string[];
  badges: string[];
};

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** One call to the API. Pass a path under the API root (for example "auth/me"). Throws ApiError on a non 2xx answer. */
export async function apiCall<T = unknown>(apiBase: string, path: string, opts: { method?: Method; body?: unknown } = {}): Promise<T> {
  const method = opts.method ?? (opts.body === undefined ? "GET" : "POST");
  const res = await fetch(`${apiBase}/${path}`, {
    method,
    credentials: "include",
    headers: opts.body === undefined ? undefined : { "Content-Type": "application/json" },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Something went wrong.", data.fieldErrors ?? {}, data.code);
  return data as T;
}

export async function memberCall(apiBase: string, path: string, body?: unknown): Promise<{ user?: Member }> {
  return apiCall(apiBase, `auth/${path}`, { method: body === undefined && path === "me" ? "GET" : "POST", body });
}

export const joinModule = (apiBase: string, module: "DIRECTORY" | "CARD" | "MARKETPLACE" | "HUB") =>
  memberCall(apiBase, "modules", { module });

export const updateProfile = (apiBase: string, body: Partial<Pick<Member, "name" | "phone" | "postcode" | "accountType">>) =>
  apiCall<{ user: Member }>(apiBase, "auth/me", { method: "PATCH", body });

export const saveOnboarding = (apiBase: string, body: { skip: true } | { role: string; sector: string | null; need: string }) =>
  apiCall<{ user: Member }>(apiBase, "auth/me/onboarding", { method: "PATCH", body });

/** Deletes the signed in account after the password is checked again. The API clears the session cookie. */
export const deleteAccount = (apiBase: string, password: string) => apiCall<{ ok: true }>(apiBase, "auth/me", { method: "DELETE", body: { password } });

export const changePassword = (apiBase: string, body: { currentPassword: string; newPassword: string }) =>
  apiCall<{ ok: true }>(apiBase, "auth/password", { method: "POST", body });

// Saved business details (one per account). The data keys are listed in bsd-api members.business.ts.
export type SavedProfile = { data: Record<string, unknown>; step: number };

export const getBusinessProfile = (apiBase: string) => apiCall<SavedProfile>(apiBase, "auth/business-profile");
export const saveBusinessProfile = (apiBase: string, data: Record<string, unknown>, step: number) =>
  apiCall<SavedProfile>(apiBase, "auth/business-profile", { method: "PUT", body: { data, step } });
export const clearBusinessProfile = (apiBase: string) => apiCall<SavedProfile>(apiBase, "auth/business-profile", { method: "DELETE" });

// The member's own listings.
export type OwnListingSummary = {
  id: string;
  slug: string;
  name: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "REMOVED";
  verificationStatus: string;
  submittedAt: string;
  showEmail: boolean;
  category: { name: string };
  /** Counts that already exist in the database. No visit statistics are recorded. */
  _count: { photos: number; updateRequests: number; claimRequests: number };
};

export type OwnPhoto = { id: string; url: string; thumbUrl: string | null; isLogo: boolean };

export type OwnListing = Omit<OwnListingSummary, "_count"> & {
  photos: OwnPhoto[];
  description: string;
  servicesOffered: string[];
  ownerName: string | null;
  phone: string;
  whatsapp: string | null;
  email: string | null;
  websiteOrSocial: string | null;
  address: string | null;
  hideFullAddress: boolean;
  postcode: string;
  openingHours: string | null;
  specialNotes: string | null;
  communicationMode?: "COMMERCIAL_PUBLIC" | "PRIVACY_SECURE";
  structure?: string | null;
  languages?: string[];
  hoursJson?: Record<string, { open: string; close: string } | null> | null;
  paymentMethods?: string[];
  amenities?: string[];
  facebook?: string | null;
  instagram?: string | null;
  tiktok?: string | null;
  /** The id of the main listing when this one is a branch. */
  branchOf?: string | null;
  otherAreaText: string | null;
  serveZones: string[];
  localities: string[];
  category: { name: string; status: string; requiresOwnerName: boolean; serviceTags: string[] };
};

export const getOwnListings = (apiBase: string) => apiCall<{ items: OwnListingSummary[] }>(apiBase, "auth/listings");
export const getOwnListing = (apiBase: string, id: string) => apiCall<{ listing: OwnListing }>(apiBase, `auth/listings/${encodeURIComponent(id)}`);
export const patchOwnListing = (apiBase: string, id: string, body: Record<string, unknown>) =>
  apiCall<{ ok: true; listing: OwnListing }>(apiBase, `auth/listings/${encodeURIComponent(id)}`, { method: "PATCH", body });

// Photos. Each call answers with the full photo list of the listing.
export async function addOwnPhoto(apiBase: string, id: string, file: File): Promise<OwnPhoto[]> {
  const form = new FormData();
  form.append("photo", file);
  const res = await fetch(`${apiBase}/auth/listings/${encodeURIComponent(id)}/photos`, { method: "POST", credentials: "include", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Could not upload that photo. Please try again.", data.fieldErrors ?? {});
  return data.photos as OwnPhoto[];
}
export const removeOwnPhoto = (apiBase: string, id: string, photoId: string) =>
  apiCall<{ photos: OwnPhoto[] }>(apiBase, `auth/listings/${encodeURIComponent(id)}/photos/${encodeURIComponent(photoId)}`, { method: "DELETE" }).then((r) => r.photos);
export const setOwnLogo = (apiBase: string, id: string, photoId: string) =>
  apiCall<{ photos: OwnPhoto[] }>(apiBase, `auth/listings/${encodeURIComponent(id)}/logo/${encodeURIComponent(photoId)}`, { method: "PUT", body: {} }).then((r) => r.photos);
