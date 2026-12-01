import Link from "next/link";
import { WifiOff } from "lucide-react";
import { SosContent } from "@/components/hub/SosModal";
import { getLang } from "@/lib/i18n-server";
import { t } from "@/lib/i18n";
import { OFFLINE_TEXT, SOS_TEXT } from "@/lib/sos-i18n";

// Offline fallback (client doc 7.3). The hub service worker (public/hub-sw.js) caches this page at install and serves
// it when a page is neither reachable nor cached. Everything here works without JavaScript: plain links, tel: links
// and the SOS options as native <details>.

export const metadata = { title: "Offline", robots: { index: false } };

export default async function Page() {
  const lang = await getLang();
  const o = t(OFFLINE_TEXT, lang);
  const sos = t(SOS_TEXT, lang);
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <WifiOff className="h-8 w-8 text-navy-shell" aria-hidden="true" />
      <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight text-navy-shell sm:text-3xl">{o.title}</h1>
      <p className="mt-2 text-slate-700">{o.body}</p>
      {/* A form with no action reloads the address the person asked for (no JavaScript needed): the worker tries the network again. */}
      <form method="get">
        <button type="submit" className="press mt-4 inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">{o.retry}</button>
      </form>

      <h2 className="mt-8 font-heading text-lg font-bold text-navy-shell">{o.saved}</h2>
      <ul role="list" className="mt-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {o.links.map((l) => (
          <li key={l.href}>
            {l.href.startsWith("/") ? (
              <Link href={l.href} className="flex min-h-12 items-center px-4 font-semibold text-top-bar underline underline-offset-2">{l.label}</Link>
            ) : (
              <a href={l.href} className="flex min-h-12 items-center px-4 font-semibold text-top-bar underline underline-offset-2">{l.label}</a>
            )}
          </li>
        ))}
      </ul>

      <section aria-labelledby="offline-sos" className="mt-8 rounded-2xl border-2 border-red-200 bg-white p-4">
        <h2 id="offline-sos" className="font-heading text-lg font-bold text-red-800">{o.sos}: {sos.title}</h2>
        <SosContent text={sos} />
      </section>
    </main>
  );
}
