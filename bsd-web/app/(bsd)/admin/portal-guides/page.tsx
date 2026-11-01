"use client";

import { useState } from "react";
import { atLeast, useSession } from "@/lib/admin-session";
import { Card, ErrorNote, PageTitle, Pager, StatusPill, buttonClass, inputClass, useAdminData } from "@/components/admin/ui";
import { CATEGORY_LABEL } from "@/lib/portal";

// MOD-004 guides: English is required, the Bangla fields are optional. Published guides show on the portal.

type Guide = {
  id: string; slug: string; category: string; zoneSlug: string | null; title: string; titleBn: string | null; summary: string; summaryBn: string | null;
  body: string; bodyBn: string | null; tags: string[]; published: boolean; viewCount: number;
};
const EMPTY = { slug: "", category: "OTHER", zoneSlug: "", title: "", titleBn: "", summary: "", summaryBn: "", body: "", bodyBn: "", tags: "", published: false };
type Form = typeof EMPTY;
const input = inputClass.replace("text-sm", "text-base sm:text-sm") + " min-h-11";

export default function PortalGuidesPage() {
  const { api, admin } = useSession();
  const allowed = atLeast(admin?.role, "ADMIN");
  const [pageNo, setPageNo] = useState(1);
  const { data, error, reload } = useAdminData<{ items: Guide[]; total: number; pageSize: number }>(allowed ? `/portal/guides?page=${pageNo}` : null);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<unknown>(null);

  if (!allowed) return <Card>You do not have permission to see this page.</Card>;

  const set = (k: keyof Form, v: string | boolean) => setForm({ ...form, [k]: v });
  const open = (g?: Guide) => {
    setFieldErrors({});
    setActionError(null);
    setEditing(g ? g.id : "new");
    setForm(g ? { slug: g.slug, category: g.category, zoneSlug: g.zoneSlug ?? "", title: g.title, titleBn: g.titleBn ?? "", summary: g.summary, summaryBn: g.summaryBn ?? "", body: g.body, bodyBn: g.bodyBn ?? "", tags: g.tags.join(", "), published: g.published } : EMPTY);
  };

  async function save() {
    setFieldErrors({});
    setActionError(null);
    const body = {
      category: form.category, zoneSlug: form.zoneSlug || null, title: form.title, titleBn: form.titleBn, summary: form.summary, summaryBn: form.summaryBn,
      body: form.body, bodyBn: form.bodyBn, tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean), published: form.published,
      ...(editing === "new" && form.slug ? { slug: form.slug } : {}),
    };
    try {
      if (editing === "new") await api("/portal/guides", { method: "POST", body });
      else await api(`/portal/guides/${editing}`, { method: "PATCH", body });
      setEditing(null);
      await reload();
    } catch (e) {
      const fe = (e as { fieldErrors?: Record<string, string> }).fieldErrors;
      if (fe && Object.keys(fe).length) setFieldErrors(fe);
      setActionError(e);
    }
  }

  async function remove(g: Guide) {
    if (!window.confirm(`Delete "${g.title}"?`)) return;
    try {
      await api(`/portal/guides/${g.id}`, { method: "DELETE" });
      await reload();
    } catch (e) {
      setActionError(e);
    }
  }

  const f = (k: keyof Form, label: string, props: { area?: boolean; hint?: string } = {}) => (
    <div>
      <label htmlFor={`g-${k}`} className="text-sm font-semibold text-slate-800">{label}</label>
      {props.area ? (
        <textarea id={`g-${k}`} rows={k.startsWith("body") ? 8 : 3} value={form[k] as string} onChange={(e) => set(k, e.target.value)} className={input} />
      ) : (
        <input id={`g-${k}`} value={form[k] as string} onChange={(e) => set(k, e.target.value)} className={input} />
      )}
      {props.hint && <p className="text-xs text-slate-600">{props.hint}</p>}
      {fieldErrors[k] && <p role="alert" className="text-sm text-red-700">{fieldErrors[k]}</p>}
    </div>
  );

  return (
    <div>
      <PageTitle
        sub="Help articles for the Student & Newcomer Portal. English is required, Bangla is optional. A blank line starts a new paragraph."
        actions={<button type="button" onClick={() => open()} className={`${buttonClass} min-h-11 bg-brand-navy text-white`}>New guide</button>}
      >
        Portal guides
      </PageTitle>
      <ErrorNote error={error ?? (Object.keys(fieldErrors).length ? null : actionError)} />

      {editing && (
        <Card title={editing === "new" ? "New guide" : "Edit guide"}>
          <div className="grid gap-4 sm:grid-cols-2">
            {f("title", "Title (English)")}
            {f("titleBn", "Title (Bangla, optional)")}
            {editing === "new" && f("slug", "Web address name (optional)", { hint: "Made from the title when left empty." })}
            <div>
              <label htmlFor="g-category" className="text-sm font-semibold text-slate-800">Category</label>
              <select id="g-category" value={form.category} onChange={(e) => set("category", e.target.value)} className={input}>
                {Object.entries(CATEGORY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            {f("zoneSlug", "Zone slug (optional)", { hint: "Leave empty to show in every zone, for example zone-1." })}
            {f("tags", "Search tags", { hint: "Comma separated, lower case. Banglish spellings help here." })}
          </div>
          <div className="mt-4 space-y-4">
            {f("summary", "Summary (English)", { area: true })}
            {f("summaryBn", "Summary (Bangla, optional)", { area: true })}
            {f("body", "Guide text (English)", { area: true })}
            {f("bodyBn", "Guide text (Bangla, optional)", { area: true })}
            <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-slate-800">
              <input type="checkbox" checked={form.published} onChange={(e) => set("published", e.target.checked)} className="h-5 w-5" /> Published
            </label>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => void save()} className={`${buttonClass} min-h-11 bg-brand-navy text-white`}>Save</button>
            <button type="button" onClick={() => setEditing(null)} className={`${buttonClass} min-h-11 border border-slate-300 bg-white text-brand-navy`}>Cancel</button>
          </div>
        </Card>
      )}

      <div className="mt-4 space-y-3">
        {data?.items.map((g) => (
          <Card key={g.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="break-words font-semibold text-brand-navy">{g.title}</p>
                <p className="text-sm text-slate-600">/portal/guides/{g.slug} · {CATEGORY_LABEL[g.category] ?? g.category} · {g.viewCount} views</p>
              </div>
              <StatusPill status={g.published ? "APPROVED" : "PENDING"} />
            </div>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => open(g)} className={`${buttonClass} min-h-11 border border-slate-300 bg-white text-brand-navy`}>Edit</button>
              <button type="button" onClick={() => void remove(g)} className={`${buttonClass} min-h-11 border border-red-300 bg-white text-red-800`}>Delete</button>
            </div>
          </Card>
        ))}
        {data && data.items.length === 0 && <Card>No guides yet.</Card>}
      </div>
      {data && <Pager page={pageNo} total={data.total} pageSize={data.pageSize} onPage={setPageNo} />}
    </div>
  );
}
