"use client";

import { DAYS, LANGUAGE_OPTIONS, STRUCTURE_OPTIONS } from "@/lib/directory-actions";
import { PRIVACY_MODE_A, PRIVACY_MODE_B, PRIVACY_MODE_LABEL_FIELD, PRIVACY_RULE_NOTE } from "@/lib/shield-api";

// Directory model upgrade (Master Document, Directory section 5): business structure, communication and privacy mode,
// languages and the weekly operating hours matrix. Shared by Submit and the owner edit screen.

export type PrivacyHours = {
  communicationMode: "COMMERCIAL_PUBLIC" | "PRIVACY_SECURE";
  structure: string;
  languages: string[];
  hours: Record<string, { open: string; close: string }>;
};

export const emptyPrivacyHours: PrivacyHours = { communicationMode: "COMMERCIAL_PUBLIC", structure: "", languages: [], hours: {} };

const label = "block text-sm font-semibold text-slate-900";
const input = "mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900";

export default function PrivacyHoursFields({ value, onChange }: { value: PrivacyHours; onChange: (patch: Partial<PrivacyHours>) => void }) {
  const toggleLang = (l: string) => onChange({ languages: value.languages.includes(l) ? value.languages.filter((x) => x !== l) : [...value.languages, l] });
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

      <fieldset>
        <legend className={label}>Languages spoken <span className="font-normal text-slate-700">(optional)</span></legend>
        <div className="mt-1 flex flex-wrap gap-4">
          {LANGUAGE_OPTIONS.map((l) => (
            <label key={l} className="flex min-h-12 items-center gap-2 text-base text-slate-900">
              <input type="checkbox" checked={value.languages.includes(l)} onChange={() => toggleLang(l)} className="h-5 w-5" />
              {l === "Bengali" ? "Bengali (বাংলা)" : l}
            </label>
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
