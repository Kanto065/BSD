import type { Metadata } from "next";
import { HELP_HEAD } from "@/lib/housing-api";

export const metadata: Metadata = { title: "Housing Help and Signposts | BayConnect" };

// CLIENT-REVIEW: helpline phone numbers and the exact web addresses are not in the master document. Numbers are left
// out rather than guessed; each card links to the service's main website. Set `phone` once the client confirms it.
const SERVICES: { name: string; body: string; phone: string | null; url: string }[] = [
  { name: "Shelter Cymru", body: "Free, independent housing advice and help if you are at risk of losing your home in Wales.", phone: null, url: "https://sheltercymru.org.uk" },
  { name: "Swansea Council Tenancy Support Services", body: "Council help for tenants, including tenancy support and homelessness prevention in Swansea.", phone: null, url: "https://www.swansea.gov.uk" },
  { name: "Citizens Advice Swansea", body: "Free advice on tenancy problems, deposits, repairs and your rights.", phone: null, url: "https://www.citizensadvice.org.uk" },
];

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <h1 className="font-heading text-3xl font-bold text-navy-shell">{HELP_HEAD}</h1>
      <p className="text-slate-800">Free advice if you have a dispute with a landlord, need emergency housing, or think you have been scammed. BayConnect does not give legal advice.</p>
      <ul role="list" className="space-y-3">
        {SERVICES.map((s) => (
          <li key={s.name} className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="font-semibold text-navy-shell">{s.name}</h2>
            <p className="mt-1 text-sm text-slate-800">{s.body}</p>
            {s.phone && <p className="mt-1 text-sm"><a className="font-semibold underline" href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a></p>}
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="press mt-3 inline-flex min-h-12 items-center rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-navy-shell hover:border-top-bar">Visit {s.name}</a>
          </li>
        ))}
      </ul>
      <p className="text-sm text-slate-700">In an emergency or if you feel unsafe, call 999. Phone numbers will be added here once confirmed.</p>
    </main>
  );
}
