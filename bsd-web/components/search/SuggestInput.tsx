"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Search, Store, Tag } from "lucide-react";
import GatewayVoiceSearch from "@/components/portal/GatewayVoiceSearch";

type Row = { key: string; label: string; note?: string; href: string; category?: boolean };
type Hit = { slug: string; name: string; area: string };
type Answer = { businesses?: Hit[]; items?: Hit[]; categories: { name: string; slug: string; note?: string }[] };

// Where the suggestions come from and where they lead. Marketplace and Housing answer with `items`.
const SOURCES = {
  directory: { path: "businesses/suggest", item: "/businesses/", category: "/categories/" },
  market: { path: "market/suggest", item: "/listing/", category: "/search?category=" },
  housing: { path: "housing/suggest", item: "/housing/listing/", category: "" },
  jobs: { path: "jobs/suggest", item: "/jobs/", category: "" }, // employers and courses come as categories with their own link
} as const;

// The search box with suggestions while typing (listings with their area, then categories) and a microphone where the
// browser has one. It stays a plain form field named q, so search works before the script loads. `origin` is set on the
// Pass site, where the suggested pages are on bsd.wales.
export default function SuggestInput({ apiBase, id, label, placeholder, defaultValue = "", origin = "", source = "directory" }: { source?: keyof typeof SOURCES; apiBase: string; id: string; label: string; placeholder: string; defaultValue?: string; origin?: string }) {
  const list = useId();
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const q = text.trim();
    if (q.length < 2) return setRows([]);
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`${apiBase}/${SOURCES[source].path}?q=${encodeURIComponent(q.slice(0, 60))}`, { signal: ctl.signal })
        .then((r) => (r.ok ? (r.json() as Promise<Answer>) : Promise.reject(new Error("suggest"))))
        .then((d) => {
          setRows([
            ...(d.businesses ?? d.items ?? []).map((b) => ({ key: b.slug, label: b.name, note: b.area, href: origin + SOURCES[source].item + b.slug })),
            ...d.categories.map((c) => ({ key: `c-${c.slug}`, label: c.name, note: c.note, href: origin + SOURCES[source].category + c.slug, category: true })),
          ]);
          setActive(-1);
        })
        .catch(() => { if (!ctl.signal.aborted) setRows([]); });
    }, 200);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [text, apiBase, origin, source]);

  const shown = open && rows.length > 0;
  function onKeyDown(e: React.KeyboardEvent) {
    if (!shown) return;
    if (e.key === "Escape") setOpen(false);
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (e.key === "ArrowDown" ? (a + 1) % rows.length : a <= 0 ? rows.length - 1 : a - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      window.location.assign(rows[active]!.href);
    }
  }

  return (
    <div className="relative flex min-w-0 flex-1 items-center gap-2" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <label htmlFor={id} className="sr-only">{label}</label>
      <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-500" aria-hidden="true" />
      <input
        ref={input}
        id={id}
        name="q"
        type="search"
        maxLength={100}
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={shown}
        aria-controls={list}
        aria-autocomplete="list"
        aria-activedescendant={shown && active >= 0 ? `${list}-${active}` : undefined}
        onChange={(e) => { setText(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="min-h-12 w-full min-w-0 rounded-md border border-slate-300 bg-white pl-9 pr-3 text-base text-slate-900 focus:border-brand-blue focus:outline-none"
      />
      <GatewayVoiceSearch />
      <ul id={list} role="listbox" aria-label="Suggestions" hidden={!shown} className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-left shadow-lg">
        {rows.map((r, i) => (
          <li key={r.key} id={`${list}-${i}`} role="option" aria-selected={i === active}>
            <a href={r.href} tabIndex={-1} className={`flex min-h-12 items-center gap-3 px-3 text-sm text-slate-900 hover:bg-slate-100 ${i === active ? "bg-slate-100" : ""}`}>
              {r.category ? <Tag className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" /> : <Store className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />}
              <span className="min-w-0 flex-1 truncate font-medium">{r.label}</span>
              <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700">{r.note ?? "Category"}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
