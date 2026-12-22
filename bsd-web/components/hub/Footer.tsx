import Link from "next/link";
import { FOOTER, MODULES } from "@/lib/hub";
import { SHELL, tl } from "@/lib/hub-shell-i18n";
import { t, type Lang } from "@/lib/i18n";
import { isHiddenHref } from "@/lib/sections";
import InstallButton from "@/components/hub/InstallButton";
import Col from "@/components/hub/FooterCol";

// Brand line plus three link columns that fold on phones. Links to switched-off modules are left out.

function A({ href, children }: { href: string; children: React.ReactNode }) {
  const cls = "inline-flex min-h-12 items-center hover:text-white hover:underline focus-visible:outline-white";
  return href.startsWith("/") ? <Link href={href} className={cls}>{children}</Link> : <a href={href} className={cls}>{children}</a>;
}

export default function Footer({ lang = "en", hidden = [], origin = "" }: { lang?: Lang; hidden?: string[]; origin?: string }) {
  const s = t(SHELL, lang);
  const to = (href: string) => (origin && href.startsWith("/") ? origin + href : href); // other sites need the hub's full address
  const hubs = FOOTER.hubCodes.map((c) => MODULES.find((m) => m.code === c)!).filter((m) => !isHiddenHref(m.href, hidden));
  return (
    <footer className="bg-navy-shell px-4 py-8 text-sm text-slate-300 print:hidden dark:border-t dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto grid max-w-7xl gap-x-8 md:grid-cols-4">
        <div className="pb-4 md:pb-0">
          <p className="font-heading text-base font-bold text-white">BayConnect</p>
          <p className="mt-1">{s.slogan}</p>
          {/* The about line and the socials are left out until the client gives social addresses. CLIENT-REVIEW */}
          <div className="mt-3"><InstallButton label={tl(FOOTER.pwa, lang)} ios={s.installIos} other={s.installOther} /></div>
        </div>
        <Col title={s.footerHubs}>
          <ul role="list">{hubs.map((m) => <li key={m.code}><A href={to(m.href)}>{tl(m.name, lang)}</A></li>)}</ul>
        </Col>
        <Col title={s.footerUtilities}>
          <ul role="list">{FOOTER.utilities.filter((u) => !isHiddenHref(u.href, hidden)).map((u) => <li key={u.label}><A href={to(u.href)}>{tl(u.label, lang)}</A></li>)}</ul>
        </Col>
        <Col title={s.footerGovernance}>
          <ul role="list">
            {FOOTER.governance.map((g) => (
              <li key={g.label}><A href={to(g.href)}>{tl(g.label, lang)}</A></li>
            ))}
          </ul>
        </Col>
      </div>
    </footer>
  );
}
