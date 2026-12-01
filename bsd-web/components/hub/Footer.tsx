import Link from "next/link";
import { FOOTER, MODULES } from "@/lib/hub";
import { SHELL, tl } from "@/lib/hub-shell-i18n";
import { t, type Lang } from "@/lib/i18n";
import { isHiddenHref } from "@/lib/sections";
import InstallButton from "@/components/hub/InstallButton";

// Four column footer. On phones each column folds into a details accordion (open from md up through CSS only).
// Socials are plain text until the client gives addresses. CLIENT-REVIEW. Links to switched-off modules are left out.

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

export default function Footer({ lang = "en", hidden = [] }: { lang?: Lang; hidden?: string[] }) {
  const s = t(SHELL, lang);
  const hubs = FOOTER.hubCodes.map((c) => MODULES.find((m) => m.code === c)!).filter((m) => !isHiddenHref(m.href, hidden));
  return (
    <footer className="bg-navy-shell px-4 py-8 text-sm text-slate-300 print:hidden dark:border-t dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto grid max-w-7xl gap-x-8 md:grid-cols-4">
        <Col title="BayConnect">
          <p className="font-heading text-base font-bold text-white">BayConnect</p>
          <p className="mt-1 italic">{s.slogan}</p>
          <p className="mt-2 max-w-[40ch]">{tl(FOOTER.about, lang)}</p>
          <ul role="list" className="mt-2 flex flex-wrap gap-x-3" aria-label={s.socials}>
            {FOOTER.socials.map((x) => (
              <li key={x}>
                {/* CLIENT-REVIEW: no social addresses supplied yet */}
                <span className="inline-flex min-h-12 items-center text-slate-400">{x}</span>
              </li>
            ))}
          </ul>
          <InstallButton label={tl(FOOTER.pwa, lang)} ios={s.installIos} other={s.installOther} />
        </Col>
        <Col title={s.footerHubs}>
          <ul role="list">{hubs.map((m) => <li key={m.code}><A href={m.href}>{tl(m.name, lang)}</A></li>)}</ul>
        </Col>
        <Col title={s.footerUtilities}>
          <ul role="list">{FOOTER.utilities.filter((u) => !isHiddenHref(u.href, hidden)).map((u) => <li key={u.label}><A href={u.href}>{tl(u.label, lang)}</A></li>)}</ul>
        </Col>
        <Col title={s.footerGovernance}>
          <ul role="list">
            {FOOTER.governance.map((g) => (
              <li key={g.label} className="py-1">
                <A href={g.href}>{tl(g.label, lang)}</A>
                <p className="text-xs text-slate-400">{tl(g.note, lang)}</p>
              </li>
            ))}
          </ul>
        </Col>
      </div>
    </footer>
  );
}
