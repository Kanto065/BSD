import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmConsent } from "@/components/housing/Consents";
import { SubPage, card } from "@/components/hub/ui";
import { apiGet, publicApiBase } from "@/lib/api";
import { consentText } from "@/lib/housing-tools";
import type { StoredConsent } from "@/components/housing/Consents";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Permission to Sublet | BayConnect Housing", referrer: "no-referrer" };

// The private link one party opens to read and confirm the form. No account is needed: the link is the key.
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const res = await apiGet<{ role: "landlord" | "subtenant"; form: StoredConsent }>(`/housing/consent-links/${encodeURIComponent(token)}`);
  if (!res.ok && res.reason === "not_found") notFound();
  if (!res.ok) return <SubPage back="Housing & Sublet Shield" backHref="/housing" title="Permission to Sublet"><p className={card}>This form could not be loaded. Please try again shortly.</p></SubPage>;
  const { role, form: c } = res.data;
  const at = role === "landlord" ? c.landlordConfirmedAt : c.subtenantConfirmedAt;
  return (
    <SubPage back="Housing & Sublet Shield" backHref="/housing" title="Permission to Sublet" lead={`${c.tenant} asks you to confirm this form as the ${role}.`}>
      <pre className={`${card} whitespace-pre-wrap font-sans text-slate-900`}>{consentText({ landlord: c.landlord, tenant: c.tenant, subtenant: c.subtenant, address: c.address, from: c.fromDate, to: c.toDate, rentPcm: c.rentPcmPence, deposit: c.depositPence })}</pre>
      <div className="mt-5">
        {at ? <p className="font-semibold text-green-900">You confirmed this on {new Date(at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London" })}.</p> : <ConfirmConsent apiBase={publicApiBase()} token={token} />}
      </div>
    </SubPage>
  );
}
