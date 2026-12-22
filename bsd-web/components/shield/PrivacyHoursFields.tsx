"use client";

import { AMENITY_OPTIONS, PAYMENT_OPTIONS } from "@/lib/search-filters";
import { DAYS, hoursPayload, LANGUAGE_OPTIONS, STRUCTURE_OPTIONS } from "@/lib/directory-actions";
import { PRIVACY_MODE_A, PRIVACY_MODE_B, PRIVACY_MODE_LABEL_FIELD, PRIVACY_RULE_NOTE } from "@/lib/shield-api";

// Directory model upgrade (Master Document, Directory section 5): business structure, communication and privacy mode,
// languages and the weekly operating hours matrix. Shared by Submit and the owner edit screen.

export type PrivacyHours = {
  communicationMode: "COMMERCIAL_PUBLIC" | "PRIVACY_SECURE";
  structure: string;
  languages: string[];
  hours: Record<string, { open: string; close: string }>;
  paymentMethods: string[];
  amenities: string[];
  facebook: string;
  instagram: string;
  tiktok: string;
};

/** The listing's own values from the API, as the form holds them. */
export const toPrivacyHours = (l: {
  communicationMode?: PrivacyHours["communicationMode"]; structure?: string | null; languages?: string[]; hours?: Record<string, { open: string; close: string } | null> | null;
  paymentMethods?: string[]; amenities?: string[]; facebook?: string | null; instagram?: string | null; tiktok?: string | null;
}): PrivacyHours => ({
  communicationMode: l.communicationMode ?? "COMMERCIAL_PUBLIC",
  structure: l.structure ?? "",
  languages: l.languages ?? [],
  hours: Object.fromEntries(Object.entries(l.hours ?? {}).filter((e): e is [string, { open: string; close: string }] => !!e[1])),
  paymentMethods: l.paymentMethods ?? [],
  amenities: l.amenities ?? [],
  facebook: l.facebook ?? "",
  instagram: l.instagram ?? "",
  tiktok: l.tiktok ?? "",
});

/** The same values as the owner and admin edit calls expect them. */
export const privacyHoursBody = (v: PrivacyHours) => ({
  communicationMode: v.communicationMode,
  structure: v.structure || null,
  languages: v.languages,
  hoursJson: hoursPayload(v.hours),
  paymentMethods: v.paymentMethods,
  amenities: v.amenities,
  facebook: v.facebook.trim(),
  instagram: v.instagram.trim(),
  tiktok: v.tiktok.trim(),
});

export const emptyPrivacyHours: PrivacyHours = { communicationMode: "COMMERCIAL_PUBLIC", structure: "", languages: [], hours: {}, paymentMethods: [], amenities: [], facebook: "", instagram: "", tiktok: "" };

const label = "block text-sm font-semibold text-slate-900";
const input = "mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900";

const SOCIALS = [["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"]] as const;

export default function PrivacyHoursFields({ value, onChange, errors = {} }: { value: PrivacyHours; onChange: (patch: Partial<PrivacyHours>) => void; errors?: Record<string, string | undefined> }) {
  const toggled = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const checks = (key: "languages" | "paymentMethods" | "amenities", title: string, options: readonly string[]) => (
    <fieldset>
      <legend className={label}>{title} <span className="font-normal text-slate-700">(optional)</span></legend>
      <div className="mt-1 flex flex-wrap gap-x-5">
        {options.map((o) => (
          <label key={o} className="flex min-h-12 items-center gap-2 text-base text-slate-900">
            <input type="checkbox" checked={value[key].includes(o)} onChange={() => onChange({ [key]: toggled(value[key], o) })} className="h-5 w-5" />
            {o === "Bengali" ? "Bengali (বাংলা)" : o}
          </label>
        ))}
      </div>
    </fieldset>
  );
  const setDay = (k: string, part: "open" | "close", v: string) => onChange({ hours: { ...value.hours, [k]: { open: value.hours[k]?.open ?? "", close: value.hours[k]?.close ?? "", [part]: v } } });
  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="structure" className={label}>Business structure <span className="font-normal text-slate-700">(optional)</span></label>
        <select id="structure" value={value.structure} onChange={(e) => onChange({ structure: e.target.value })} className={input}>
          <option value="">Choose one</option>
          {STRUCTURE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {checks("languages", "Languages spoken", LANGUAGE_OPTIONS)}
      {checks("paymentMethods", "Payment methods", PAYMENT_OPTIONS)}
      {checks("amenities", "Amenities", AMENITY_OPTIONS)}

      <fieldset>
        <legend className={label}>Social media <span className="font-normal text-slate-700">(optional, page name or full address)</span></legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          {SOCIALS.map(([k, name]) => (
            <div key={k}>
              <label htmlFor={k} className="text-sm font-medium text-slate-900">{name}</label>
              <input id={k} value={value[k]} onChange={(e) => onChange({ [k]: e.target.value })} maxLength={300} autoCapitalize="none" spellCheck={false} placeholder="@yourpage" aria-invalid={errors[k] ? true : undefined} aria-describedby={errors[k] ? `${k}-error` : undefined} className={input} />
              {errors[k] && <p id={`${k}-error`} className="mt-1 text-sm text-red-700">{errors[k]}</p>}
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={label}>Weekly operating hours <span className="font-normal text-slate-700">(optional, 24 hour time, leave blank when closed)</span></legend>
        <div className="mt-2 space-y-2">
          {DAYS.map(([k, name]) => (
            <div key={k} className="grid grid-cols-[6.5rem_1fr_1fr] items-center gap-2">
              <span className="text-sm font-medium text-slate-900">{name}</span>
              <input type="time" aria-label={`${name} opens`} value={value.hours[k]?.open ?? ""} onChange={(e) => setDay(k, "open", e.target.value)} className={`${input} mt-0`} />
              <input type="time" aria-label={`${name} closes`} value={value.hours[k]?.close ?? ""} onChange={(e) => setDay(k, "close", e.target.value)} className={`${input} mt-0`} />
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={label}>{PRIVACY_MODE_LABEL_FIELD}</legend>
        <label className="mt-2 flex min-h-12 items-start gap-3 text-base text-slate-900">
          <input type="radio" name="communicationMode" checked={value.communicationMode === "COMMERCIAL_PUBLIC"} onChange={() => onChange({ communicationMode: "COMMERCIAL_PUBLIC" })} className="mt-1 h-5 w-5" />
          <span>{PRIVACY_MODE_A}</span>
        </label>
        <label className="flex min-h-12 items-start gap-3 text-base text-slate-900">
          <input type="radio" name="communicationMode" checked={value.communicationMode === "PRIVACY_SECURE"} onChange={() => onChange({ communicationMode: "PRIVACY_SECURE" })} className="mt-1 h-5 w-5" />
          <span>{PRIVACY_MODE_B}</span>
        </label>
        <p className="mt-2 text-sm text-slate-800">{PRIVACY_RULE_NOTE}</p>
      </fieldset>
    </div>
  );
}
