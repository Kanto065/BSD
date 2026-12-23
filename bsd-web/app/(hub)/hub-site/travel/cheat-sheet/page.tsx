import { apiGet, publicApiBase } from "@/lib/api";
import { SubPage, btnOutline, card } from "@/components/hub/ui";
import { PrintButton } from "@/components/hub/DownloadLink";
import { BUS_BAY_MAP, CHECKLIST, COPY, SOS_LINES, duration, type TransitRoute } from "@/lib/travel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Welcome Swansea Cheat-Sheet | BayConnect Travel" };

// A one page sheet that prints well (save as PDF from the print dialog). No outside service is used to make it.
export default async function Page() {
  const r = await apiGet<{ items: TransitRoute[] }>("/travel/routes");
  const routes = r.ok ? r.data.items : [];
  const apiBase = publicApiBase();
  return (
    <SubPage back="Travel & Mobility Guide" backHref="/travel" title="Welcome Swansea Cheat-Sheet" lead="Save this page or print it. You can read it without mobile data once it is saved." wide>
      <div className="mb-5 flex flex-wrap gap-3 print:hidden">
        <PrintButton apiBase={apiBase} slug="welcome-swansea-cheat-sheet" className={btnOutline}>Print or save as PDF</PrintButton>
      </div>
      <section className={card}>
        <h2 className="font-heading text-xl font-bold text-navy-shell">Your first 7 days</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-800">{CHECKLIST.map((d) => <li key={d.day}>{d.title}</li>)}</ol>
      </section>
      <section className={`${card} mt-4`}>
        <h2 className="font-heading text-xl font-bold text-navy-shell">Emergency numbers</h2>
        <ul className="mt-2 space-y-1 text-slate-800">{SOS_LINES.map((l) => <li key={l.label}>{l.label}</li>)}</ul>
      </section>
      {routes.length > 0 && (
        <section className={`${card} mt-4`}>
          <h2 className="font-heading text-xl font-bold text-navy-shell">Coach and train from Swansea</h2>
          <ul className="mt-2 space-y-2 text-slate-800">
            {routes.map((x) => <li key={x.id}>{x.operator} {x.service}: {x.origin} to {x.destination}. Departures {x.departures}. About {duration(x.durationMin)}.</li>)}
          </ul>
          <ul className="mt-3 space-y-1 text-slate-800">
            <li>GWR customer support: <a className="underline" href="tel:03457000125">03457 000 125</a></li>
            <li>National Express help: <a className="underline" href="https://www.nationalexpress.com/en/help/contact">nationalexpress.com/en/help/contact</a></li>
            <li>Bay map: <a className="underline" href={BUS_BAY_MAP}>Swansea Bus Station</a></li>
            <li>Terminal maps: <a className="underline" href="https://www.heathrow.com/at-the-airport/airport-maps">heathrow.com/at-the-airport/airport-maps</a></li>
          </ul>
          <p className="mt-2 text-sm text-slate-700">Check the operator for today&apos;s times.</p>
        </section>
      )}
      <p className="mt-4 text-sm text-slate-700">{COPY.oisc}</p>
    </SubPage>
  );
}
