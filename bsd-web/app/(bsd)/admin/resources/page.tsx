"use client";

import { useState } from "react";
import ContentManager from "@/components/admin/ContentManager";
import { PageTitle } from "@/components/admin/ui";

// Resources & Heritage (MOD-009): the drop-in timetable and the guides, heritage stories and downloads. API: resources.routes.ts.

const pill = (on: boolean) => `min-h-11 rounded-full px-4 text-sm font-semibold ${on ? "bg-brand-navy text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`;

export default function Page() {
  const [tab, setTab] = useState<"dropins" | "items">("dropins");
  return (
    <div>
      <PageTitle sub="Edit what the public Resources page shows. Weekday 0 is Monday and 6 is Sunday. Leave the times empty to show 'to be confirmed'.">Resources</PageTitle>
      <div className="mb-4 flex gap-2">
        <button type="button" className={pill(tab === "dropins")} onClick={() => setTab("dropins")}>Drop-in timetable</button>
        <button type="button" className={pill(tab === "items")} onClick={() => setTab("items")}>Guides, heritage, downloads</button>
      </div>
      {tab === "dropins" ? (
        <ContentManager key="d" path="/resources/dropins" title={(r) => `${r.name} (${r.district})`} fields={[
          { key: "name", label: "Name" }, { key: "location", label: "Location" }, { key: "district", label: "District", hint: "SA2" },
          { key: "weekday", label: "Weekday", type: "number", nullable: true, hint: "0 to 6" }, { key: "opensAt", label: "Opens", hint: "HH:MM" }, { key: "closesAt", label: "Closes", hint: "HH:MM" },
          { key: "services", label: "Services", type: "textarea" }, { key: "mapUrl", label: "Map link" }, { key: "sortOrder", label: "Order", type: "number" }, { key: "active", label: "Shown", type: "checkbox" },
        ]} />
      ) : (
        <ContentManager key="i" path="/resources/items" title={(r) => `${r.title} [${r.kind}] ${r.downloads} downloads`} fields={[
          { key: "kind", label: "Kind", type: "select", options: ["GUIDE", "HERITAGE", "DOWNLOAD"] }, { key: "slug", label: "Web address name", hint: "lower-case-words" }, { key: "title", label: "Title" },
          { key: "summary", label: "Summary", type: "textarea" }, { key: "body", label: "Text", type: "textarea" }, { key: "fileUrl", label: "File or link", hint: "https://" },
          { key: "sortOrder", label: "Order", type: "number" }, { key: "published", label: "Published", type: "checkbox" },
        ]} />
      )}
    </div>
  );
}
