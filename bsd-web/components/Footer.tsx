import Link from "next/link";
import { BadgeCheck, Check, Download, Globe, Lock, Plus, Ticket } from "lucide-react";
import { SITES } from "@/lib/site";
import Logo from "@/components/Logo";
import Col from "@/components/hub/FooterCol";
import { hiddenPaths, isVisible, sectionText, type SiteConfig } from "@/lib/sections";
import { SUPPORT_EMAIL, ZONES, zoneLabel } from "@/lib/content";

// Column 2 to 4 links follow "Website Footer Structural Layout". The Coverage Area link points at
// /coverage-area directly, which is where /coverage redirects to.
const ALL_QUICK_LINKS = [
  { href: "/", label: "Home" },
  { href: "/categories", label: "Search Directory" },
  { href: "/coverage-area", label: "Coverage Area (SA1 – SA34)" },
  { href: "/community-initiative", label: "About Initiative" },
  { href: "/faq", label: "Frequently Asked Questions" },
  { href: "/contact", label: "Contact Support" },
];

const ALL_LEGAL_LINKS = [
  { href: "/free-access", label: "Free Access Policy" },
  { href: "/privacy", label: "Privacy Policy & GDPR Terms" },
  { href: "/community-guidelines", label: "Community Guidelines" },
  { href: "/complaints", label: "Complaints & Escalation Policy" },
  { href: "/financial-transparency", label: "Financial Transparency" },
  { href: "/bayconnect", label: "Powered by BayConnect" },
];

const linkClass = "inline-flex min-h-11 items-center text-slate-600 transition-colors hover:text-brand-blue hover:underline";

export default function Footer({ config }: { config: SiteConfig }) {
  const hidden = hiddenPaths(config);
  const QUICK_LINKS = ALL_QUICK_LINKS.filter((l) => !hidden.includes(l.href));
  const LEGAL_LINKS = ALL_LEGAL_LINKS.filter((l) => !hidden.includes(l.href));

  return (
    <footer>
      {/* Pre-footer call-to-action banner */}
      {isVisible(config, "footer-cta") && (<section className="on-dark bg-brand-navy px-4 py-12 text-center text-white sm:px-6">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-bold sm:text-3xl">{sectionText(config, "footer-cta", "title")}</h2>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/submit"
              className="press inline-flex items-center gap-2 rounded-md bg-white px-6 py-3 font-semibold text-brand-navy shadow-sm hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Business Free
            </Link>
            <a href={SITES.card.origin} className="press inline-flex min-h-12 items-center gap-2 rounded-md border border-white px-6 py-3 font-semibold text-white hover:bg-white/10">
              <Ticket className="h-4 w-4" aria-hidden="true" />
              Claim Privilege Pass
            </a>
            {!hidden.includes("/download-pdf") && (<Link
              href="/download-pdf"
              className="press inline-flex items-center gap-2 rounded-md border border-white px-6 py-3 font-semibold text-white hover:bg-white/10"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download Coverage Guide (PDF)
            </Link>)}
          </div>
        </div>
      </section>)}

      <section aria-labelledby="trust-h" className="border-t border-slate-200 bg-white px-4 py-6">
        <h2 id="trust-h" className="text-center text-base font-semibold text-brand-navy">Why Trust BSD Wales?</h2>
        <ul role="list" className="mx-auto mt-2 flex max-w-5xl flex-wrap justify-center gap-x-6 gap-y-1 text-sm font-medium text-slate-700">
          {["Community Verified Listings", "Local South Wales Coverage", "Privilege Partner Offers", "GDPR-Friendly Business Profiles"].map((t) => (
            <li key={t} className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-green-700" aria-hidden="true" />{t}</li>
          ))}
        </ul>
      </section>

      <div className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-0 px-4 py-10 sm:px-6 md:grid-cols-2 lg:grid-cols-4 [&>div]:pb-4">
          {/* Column 1: directory profile and mission */}
          <div>
            <Logo className="h-14" />
            <ul className="mt-2 text-sm font-medium">
              <li>
                <Link href="/verification-policy" className="inline-flex min-h-11 items-center gap-2 text-brand-teal-dark hover:underline">
                  <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                  Community Verified
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="inline-flex min-h-11 items-center gap-2 text-brand-teal-dark hover:underline">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  UK GDPR Compliant
                </Link>
              </li>
              <li>
                <Link href="/free-access" className="inline-flex min-h-11 items-center gap-2 text-brand-teal-dark hover:underline">
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  100% Free Access
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: quick links */}
          <nav aria-label="Quick links">
            <Col title="Quick Links" tone="light">
              <ul className="pb-3 text-sm">
              {QUICK_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={linkClass}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            </Col>
          </nav>

          {/* Column 3: coverage zones */}
          <nav aria-label="Coverage zones">
            <Col title="Coverage Zones" tone="light">
              <ul className="pb-3 text-sm">
              {ZONES.map((z) => (
                <li key={z.slug}>
                  <Link href={`/${z.slug}`} className={linkClass}>
                    {zoneLabel(z)}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/verification-policy" className={linkClass}>
                  Verification Standards
                </Link>
              </li>
              <li>
                <Link href="/submit" className={linkClass}>
                  Submit Free Listing
                </Link>
              </li>
            </ul>
            </Col>
          </nav>

          {/* Column 4: legal and governance */}
          <nav aria-label="Legal and governance">
            <Col title="Legal & Governance" tone="light">
              <ul className="pb-3 text-sm">
              {LEGAL_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={linkClass}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            </Col>
          </nav>
        </div>

        {/* Contact and support info bar */}
        <div className="border-t border-slate-200">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-sm text-slate-600 sm:px-6 md:flex-row md:flex-wrap md:items-center md:gap-x-6">
            <span>
              Support:{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="inline-flex min-h-11 items-center font-medium text-brand-teal-dark hover:underline">
                {SUPPORT_EMAIL}
              </a>
            </span>
            <span>Operations: BayConnect Team, Swansea Bay, UK</span>
          </div>
        </div>

        {/* Footer bottom bar */}
        <div className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:px-6 md:flex-row md:items-center md:justify-between">
            {/* The copyright and creative partner line is in the legal strip below every page. */}
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {/* CLIENT-REVIEW: the Legal Disclaimer link is not in the v2 footer link list. It is added here so
                  the disclaimer page stays reachable from every page. */}
              <Link href="/legal" className="inline-flex min-h-11 items-center hover:text-brand-blue hover:underline">
                Legal Disclaimer
              </Link>
              <span aria-hidden="true">|</span>
              <Link href="/bayconnect" className="inline-flex min-h-11 items-center hover:text-brand-blue hover:underline">
                Powered by BayConnect
              </Link>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
