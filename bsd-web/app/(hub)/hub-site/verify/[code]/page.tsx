import { apiGet } from "@/lib/api";
import { SubPage, card } from "@/components/hub/ui";
import type { Verified } from "@/lib/impact";

export const dynamic = "force-dynamic";
export const metadata = { title: "Credential check | BayConnect", robots: { index: false } };

// Public result: initials, tier, badges, hours and issue date. The full name shows only when the volunteer turned that on.
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const r = await apiGet<Verified>(`/impact/verify/${encodeURIComponent(code.toUpperCase())}`);
  return (
    <SubPage back="Verify another" backHref="/verify" title="Credential check">
      {!r.ok ? (
        <p role="alert" className={`${card} font-semibold text-red-800`}>{r.reason === "not_found" ? "No credential with that ID was found." : "The check could not be completed. Please try again."}</p>
      ) : (
        <div role="status" className={card}>
          <p className={`text-lg font-bold ${r.data.valid ? "text-emerald-900" : "text-red-800"}`}>{r.data.valid ? "Verified by BayConnect Management Panel" : "This credential has been withdrawn"}</p>
          <dl className="mt-3 space-y-1 text-slate-900">
            <div><dt className="inline font-semibold">Reference ID: </dt><dd className="inline">{r.data.code}</dd></div>
            <div><dt className="inline font-semibold">Volunteer: </dt><dd className="inline">{r.data.name ?? r.data.initials}</dd></div>
            {!!r.data.badges?.length && <div><dt className="inline font-semibold">Earned Badges: </dt><dd className="inline">{r.data.badges.join(", ")}</dd></div>}
            <div><dt className="inline font-semibold">Credential tier: </dt><dd className="inline">{r.data.tier.charAt(0)}{r.data.tier.slice(1).toLowerCase()}</dd></div>
            <div><dt className="inline font-semibold">Verified hours: </dt><dd className="inline">{r.data.hours}</dd></div>
            <div><dt className="inline font-semibold">Issued: </dt><dd className="inline">{new Date(r.data.issuedAt).toLocaleDateString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "long", year: "numeric" })}</dd></div>
          </dl>
        </div>
      )}
    </SubPage>
  );
}
