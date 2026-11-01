import Link from "next/link";
import { FOOTER, MODULES } from "@/lib/hub";

// Four column footer. On phones each column folds into a details accordion (open from md up through CSS only).
// Socials are plain text until the client gives addresses. CLIENT-REVIEW.

function A({ href, children }: { href: string; children: React.ReactNode }) {
  const cls = "inline-flex min-h-12 items-center hover:text-white hover:underline focus-visible:outline-white";
  return href.startsWith("/") ? <Link href={href} className={cls}>{children}</Link> : <a href={href} className={cls}>{children}</a>;
}

function Col({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group border-b border-white/10 md:border-0 md:[&>summary]:pointer-events-none" open>
      <summary className="flex min-h-12 cursor-pointer items-center font-heading text-sm font-bold text-white md:cursor-default">{title}</summary>
      {children}
    </details>
  );
}

export default function Footer() {
  const hubs = FOOTER.hubCodes.map((c) => MODULES.find((m) => m.code === c)!);
  return (
    <footer className="bg-navy-shell px-4 py-8 text-sm text-slate-300 print:hidden">
      <div className="mx-auto grid max-w-7xl gap-x-8 md:grid-cols-4">
        <Col title="BayConnect">
          <p className="font-heading text-base font-bold text-white">BayConnect</p>
          <p className="mt-1 italic">{FOOTER.slogan}</p>
          <p className="mt-2 max-w-[40ch]">{FOOTER.about}</p>
          <ul role="list" className="mt-2 flex flex-wrap gap-x-3" aria-label="Social channels">
            {FOOTER.socials.map((s) => (
              <li key={s}>
                {/* CLIENT-REVIEW: no social addresses supplied yet */}
                <span className="inline-flex min-h-12 items-center text-slate-400">{s}</span>
              </li>
            ))}
          </ul>
          <p className="mt-1 inline-flex min-h-12 items-center rounded-lg border border-white/30 px-3 font-semibold text-white">{FOOTER.pwa}</p>
        </Col>
        <Col title="Ecosystem Hubs">
          <ul role="list">{hubs.map((m) => <li key={m.code}><A href={m.href}>{m.name}</A></li>)}</ul>
        </Col>
        <Col title="Essential Utilities & Guides">
          <ul role="list">{FOOTER.utilities.map((u) => <li key={u.label}><A href={u.href}>{u.label}</A></li>)}</ul>
        </Col>
        <Col title="Governance, Legal Hubs & Helpdesk">
          <ul role="list">
            {FOOTER.governance.map((g) => (
              <li key={g.label} className="py-1">
                <A href={g.href}>{g.label}</A>
                <p className="text-xs text-slate-400">{g.note}</p>
              </li>
            ))}
          </ul>
        </Col>
      </div>
    </footer>
  );
}
