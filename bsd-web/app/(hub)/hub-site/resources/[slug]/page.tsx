import { notFound } from "next/navigation";
import { apiGet, publicApiBase } from "@/lib/api";
import { SubPage, btnOutline } from "@/components/hub/ui";
import DownloadLink from "@/components/hub/DownloadLink";
import type { ItemFull } from "@/lib/resources";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await apiGet<ItemFull>(`/resources/items/${encodeURIComponent(slug)}`);
  if (!r.ok) notFound();
  const i = r.data;
  return (
    <SubPage back="Resources & Heritage" backHref="/resources" title={i.title} lead={i.summary}>
      {i.body && <div className="max-w-[65ch] space-y-3 whitespace-pre-line text-slate-800">{i.body}</div>}
      {i.fileUrl && <div className="mt-5"><DownloadLink apiBase={publicApiBase()} slug={i.slug} href={i.fileUrl} className={btnOutline}>Download</DownloadLink></div>}
    </SubPage>
  );
}
