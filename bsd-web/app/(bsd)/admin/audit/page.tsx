"use client";

import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorNote, PageTitle, Pager, SkeletonRows, fmtDate, tableClass, tableWrapClass, theadClass, useAdminData } from "@/components/admin/ui";

type Entry = { id: string; action: string; entityType: string; entityId: string; details: unknown; createdAt: string; admin: { name: string; email: string } };
type PurgeLine = { id: string; message: string; createdAt: string };

const pill = (on: boolean) => `min-h-11 rounded-full px-4 text-sm font-semibold ${on ? "bg-brand-navy text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`;

// Every admin action, newest first, and the anonymised GDPR purge log. Read-only.
export default function AuditPage() {
  const [tab, setTab] = useState<"actions" | "purge">("actions");
  return (
    <div>
      <PageTitle sub="Every action taken in the admin panel, and every identity document purge, newest first.">Audit log</PageTitle>
      <div className="mb-4 flex gap-2">
        <button type="button" className={pill(tab === "actions")} aria-pressed={tab === "actions"} onClick={() => setTab("actions")}>Admin actions</button>
        <button type="button" className={pill(tab === "purge")} aria-pressed={tab === "purge"} onClick={() => setTab("purge")}>GDPR purge log</button>
      </div>
      {tab === "actions" ? <Actions /> : <PurgeLog />}
    </div>
  );
}

function PurgeLog() {
  const [pageNo, setPageNo] = useState(1);
  const { data, error, loading } = useAdminData<{ items: PurgeLine[]; total: number; page: number; pageSize: number }>(`/purge-log?page=${pageNo}&pageSize=50`);
  return (
    <>
      <p className="mb-3 text-sm text-slate-600">Uploaded ID documents are deleted 24 hours after a decision. Each deletion leaves one line here with no name, file or contact detail.</p>
      <ErrorNote error={error} />
      <div className={tableWrapClass}>
        <table className={tableClass}>
          <thead className={theadClass}>
            <tr>
              <th className="px-4 py-3">Log entry (UTC)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && !data && <SkeletonRows cols={1} />}
            {data && data.items.length === 0 && (
              <tr>
                <td>
                  <EmptyState title="No purges yet">A line appears here each time an identity document is deleted.</EmptyState>
                </td>
              </tr>
            )}
            {data?.items.map((e) => (
              <tr key={e.id}>
                <td className="px-4 py-3 font-mono text-xs">{e.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPageNo} />}
    </>
  );
}

function Actions() {
  const [pageNo, setPageNo] = useState(1);
  const { data, error, loading } = useAdminData<{ items: Entry[]; total: number; page: number; pageSize: number }>(`/audit-log?page=${pageNo}&pageSize=50`);

  return (
    <>
      <ErrorNote error={error} />
      <div className={tableWrapClass}>
        <table className={tableClass}>
          <thead className={theadClass}>
            <tr>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Who</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Record</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && !data && <SkeletonRows cols={4} />}
            {data && data.items.length === 0 && (
              <tr>
                <td colSpan={4}>
                  <EmptyState title="No actions yet">Every approval, rejection and change made in the admin panel is recorded here.</EmptyState>
                </td>
              </tr>
            )}
            {data?.items.map((e) => (
              <tr key={e.id}>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{fmtDate(e.createdAt)}</td>
                <td className="px-4 py-3">{e.admin.name}</td>
                <td className="px-4 py-3 font-mono text-xs">{e.action}</td>
                <td className="px-4 py-3">
                  {e.entityType === "Business" ? (
                    <Link href={`/admin/listings/${e.entityId}`} className="text-brand-teal-dark hover:underline">
                      Listing
                    </Link>
                  ) : (
                    <span className="text-slate-600">{e.entityType}</span>
                  )}
                  {e.details ? <p className="max-w-md truncate text-xs text-slate-500">{JSON.stringify(e.details)}</p> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPageNo} />}
    </>
  );
}
