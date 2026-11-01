"use client";

import { useState } from "react";
import { useSession } from "@/lib/admin-session";
import { Card, ErrorNote, buttonClass, inputClass, useAdminData } from "@/components/admin/ui";

// A list with add, edit and delete for one admin-edited table (drop-ins, resources, transit routes). The API side is
// bsd-api admin.crud.ts. Fields are described once, so each screen is a few lines.

export type FieldSpec = {
  key: string; label: string; type?: "text" | "textarea" | "number" | "checkbox" | "select" | "time"; options?: string[]; hint?: string;
  /** Number shown in pounds but stored in pence. */
  pounds?: boolean; nullable?: boolean;
};
type Row = Record<string, unknown> & { id: string };

const ghost = `${buttonClass} min-h-11 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const solid = `${buttonClass} min-h-11 bg-brand-navy text-white hover:bg-brand-navy/90`;

function blank(fields: FieldSpec[]): Record<string, unknown> {
  return Object.fromEntries(fields.map((f) => [f.key, f.type === "checkbox" ? true : f.type === "number" ? (f.nullable ? null : 0) : f.type === "select" ? f.options![0] : ""]));
}

export default function ContentManager({ path, fields, title, extra }: { path: string; fields: FieldSpec[]; title: (r: Row) => string; extra?: (r: Row, reload: () => Promise<void>) => React.ReactNode }) {
  const { api } = useSession();
  const { data, error, reload } = useAdminData<{ items: Row[] }>(path);
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);
  const [err, setErr] = useState<unknown>(null);

  async function save() {
    if (!edit) return;
    const body: Record<string, unknown> = {};
    for (const f of fields) {
      const v = edit[f.key];
      body[f.key] = f.type === "number" ? (v === "" || v == null ? (f.nullable ? null : 0) : Number(v)) : f.nullable && v === "" ? null : v;
    }
    try {
      await api(edit.id ? `${path}/${edit.id}` : path, { method: edit.id ? "PUT" : "POST", body });
      setEdit(null);
      setErr(null);
      await reload();
    } catch (e) { setErr(e); }
  }
  async function remove(r: Row) {
    if (!window.confirm(`Delete "${title(r)}"?`)) return;
    try { await api(`${path}/${r.id}`, { method: "DELETE" }); setErr(null); await reload(); } catch (e) { setErr(e); }
  }
  const show = (f: FieldSpec, v: unknown) => (f.type === "number" && f.pounds && typeof v === "number" ? (v / 100).toFixed(2) : v);
  const set = (f: FieldSpec, raw: string | boolean) =>
    setEdit((p) => ({ ...p!, [f.key]: f.type === "number" && f.pounds && typeof raw === "string" ? (raw === "" ? "" : Math.round(parseFloat(raw) * 100)) : raw }));

  return (
    <div>
      <ErrorNote error={error ?? err} />
      <button type="button" className={`${solid} mb-4`} onClick={() => setEdit(blank(fields))}>Add</button>
      {edit && (
        <Card title={edit.id ? "Edit" : "Add"}>
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <label key={f.key} className={`text-xs font-semibold ${f.type === "textarea" ? "sm:col-span-2" : ""}`}>
                {f.type === "checkbox" ? (
                  <span className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={!!edit[f.key]} onChange={(e) => set(f, e.target.checked)} className="h-5 w-5" /> {f.label}</span>
                ) : (
                  <>
                    {f.label}{f.hint ? ` (${f.hint})` : ""}
                    {f.type === "textarea" ? <textarea rows={5} value={String(edit[f.key] ?? "")} onChange={(e) => set(f, e.target.value)} className={inputClass} />
                      : f.type === "select" ? <select value={String(edit[f.key])} onChange={(e) => set(f, e.target.value)} className={inputClass}>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
                      : <input type={f.type === "number" ? "number" : "text"} step={f.pounds ? "0.01" : undefined} value={String(show(f, edit[f.key]) ?? "")} onChange={(e) => set(f, e.target.value)} className={inputClass} />}
                  </>
                )}
              </label>
            ))}
          </div>
          <div className="mt-3 flex gap-2"><button type="button" className={solid} onClick={() => void save()}>Save</button><button type="button" className={ghost} onClick={() => setEdit(null)}>Cancel</button></div>
        </Card>
      )}
      <div className="space-y-3">
        {data?.items.map((r) => (
          <Card key={r.id}>
            <p className="font-semibold text-brand-navy">{title(r)}</p>
            <div className="mt-2 flex gap-2"><button type="button" className={ghost} onClick={() => setEdit({ ...r })}>Edit</button><button type="button" className={ghost} onClick={() => void remove(r)}>Delete</button>{extra?.(r, reload)}</div>
          </Card>
        ))}
        {data && data.items.length === 0 && <p className="text-sm text-slate-600">Nothing here yet.</p>}
      </div>
    </div>
  );
}
