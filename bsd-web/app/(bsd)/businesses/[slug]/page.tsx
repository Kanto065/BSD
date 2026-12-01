import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Clock, ExternalLink, Globe, Languages, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ArrowLink } from "@/components/ArrowLink";
import VerificationBadge from "@/components/VerificationBadge";
import { businessBySlug, publicApiBase, safeExternalUrl, whatsappLink } from "@/lib/api";
import ListingRequests from "@/components/ListingRequests";
import { SITE_URL } from "@/lib/content";
import { locationView } from "@/lib/business-profile";
import { hoursRows, whatsappInquiryLink } from "@/lib/directory-actions";
import ShieldActions from "@/components/shield/ShieldActions";
import OfferCard from "@/components/OfferCard";
import { CopyPostcode, SaveShare } from "@/components/BusinessActions";

// Rendered on every visit with fresh data from the API, so a listing approved, edited or removed in the admin panel
// shows up straight away (no cached copy on the server or in the browser).
export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const result = await businessBySlug(slug);
  if (!result.ok) return { title: "Listing not found", robots: { index: false, follow: false } };
  const b = result.data;
  const where = b.localities[0]?.name ?? b.zone.name;
  const description = `${b.name}, ${b.category.name} in ${where}. ${b.description}`.slice(0, 200);
  return {
    title: b.name,
    description,
    alternates: { canonical: `/businesses/${b.slug}` },
    openGraph: { title: b.name, description, url: `${SITE_URL}/businesses/${b.slug}` },
  };
}

// Text that owners typed is rendered as plain text by React. The one place a value becomes a link is guarded:
// only real http(s) URLs (see safeExternalUrl), and WhatsApp numbers are reduced to digits.
export default async function BusinessPage({ params }: { params: Params }) {
  const { slug } = await params;
  const result = await businessBySlug(slug);
  if (!result.ok) {
    if (result.reason === "not_found") notFound();
    // Shows the "try again" page (app/error.tsx) rather than a page with missing details.
    throw new Error("The BSD API is unavailable");
  }
  const b = result.data;

  const website = safeExternalUrl(b.websiteOrSocial);
  const waBase = b.whatsapp ? whatsappLink(b.whatsapp) : null;
  // The enquiry opens with the client's sentence and a reference (#BC-SA1-1234) so the owner can see where it came from.
  const wa = waBase ? whatsappInquiryLink(waBase, b.name, b.slug, b.postcodeDistrict) : null;
  const secure = b.communicationMode === "PRIVACY_SECURE";
  const loc = locationView(b);
  const mapUrl = loc.mapUrl;
  const quickAction =
    "inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: b.name,
    description: b.description,
    url: `${SITE_URL}/businesses/${b.slug}`,
    ...(b.phone ? { telephone: b.phone } : {}),
    ...(b.email ? { email: b.email } : {}),
    // Home-based listings carry the district only, never a full postcode or street address.
    address: {
      "@type": "PostalAddress",
      ...(loc.streetAddress ? { streetAddress: loc.streetAddress } : {}),
      postalCode: loc.postalCode,
      addressRegion: "Wales",
      addressCountry: "GB",
    },
    areaServed: [...b.localities.map((l) => l.name), ...b.servedZones.map((z) => z.name)],
    ...(website ? { sameAs: [website] } : {}),
  };

  const contactLink = "inline-flex items-center gap-2 font-semibold text-brand-navy hover:text-brand-blue hover:underline";

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <script
        type="application/ld+json"
        // "<" is escaped so no text in a listing can close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <ArrowLink href={`/categories/${b.category.slug}`} direction="left" className="text-sm">
        {b.category.name}
      </ArrowLink>

      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          {b.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.logoUrl} alt={`${b.name} logo`} className="h-16 w-16 shrink-0 rounded-lg sm:h-20 sm:w-20 border border-slate-200 bg-white object-contain" />
          )}
          <div>
          <h1 className="break-words text-2xl font-bold text-brand-navy sm:text-3xl">{b.name}</h1>
          <p className="mt-1 font-medium text-brand-teal-dark">
            {b.category.name}
            {b.subcategory ? ` · ${b.subcategory.name}` : ""}
          </p>
          </div>
        </div>
        <VerificationBadge status={b.verificationStatus} />
      </header>

      {/* Phones: the main ways to get in touch straight under the name, before the description and photos. On wider
          screens the Contact box sits beside the content instead. */}
      {secure && (
        <div className="mt-6 lg:hidden">
          <ShieldActions apiBase={publicApiBase()} target="directory" slug={b.slug} signInHref="/account" messagesHref="/account/messages" />
        </div>
      )}
      <div className="mt-6 flex gap-2 lg:hidden">
        {b.phone && (
          <a href={`tel:${b.phone.replace(/\s+/g, "")}`} className={`${quickAction} bg-brand-blue text-white hover:bg-brand-navy`}>
            <Phone className="h-4 w-4" aria-hidden="true" />
            Call
          </a>
        )}
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className={`${quickAction} bg-green-700 text-white hover:bg-green-800`}>
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            WhatsApp
          </a>
        )}
        {mapUrl && (
          <a href={mapUrl} target="_blank" rel="noopener noreferrer" className={`${quickAction} border border-slate-300 text-brand-navy hover:bg-slate-50`}>
            <MapPin className="h-4 w-4" aria-hidden="true" />
            Map
          </a>
        )}
      </div>

      <div className="mt-3">
        <SaveShare slug={b.slug} name={b.name} apiBase={publicApiBase()} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-8">
          {b.offer && <OfferCard offer={b.offer} apiBase={publicApiBase()} slug={b.slug} />}

          <section>
            <h2 className="text-xl font-semibold text-brand-navy">About</h2>
            <p className="mt-3 whitespace-pre-line text-slate-600">{b.description}</p>
          </section>

          {b.servicesOffered.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold text-brand-navy">Services Offered</h2>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-slate-600">
                {b.servicesOffered.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </section>
          )}

          {(b.openingHours || b.hours) && (
            <section>
              <h2 className="flex items-center gap-2 text-xl font-semibold text-brand-navy">
                <Clock className="h-5 w-5 text-brand-teal" aria-hidden="true" />
                Opening Hours
                {b.openNow !== undefined && b.openNow !== null && (
                  <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${b.openNow ? "bg-green-100 text-green-900" : "bg-slate-100 text-slate-800"}`}>{b.openNow ? "Open Now" : "Closed"}</span>
                )}
              </h2>
              {b.hours && (
                <dl className="mt-3 grid max-w-sm grid-cols-[8rem_1fr] gap-y-1 text-slate-700">
                  {hoursRows(b.hours).map((r) => (
                    <div key={r.day} className="contents">
                      <dt className="font-medium">{r.day}</dt>
                      <dd className="tabular-nums">{r.text}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {b.openingHours && <p className="mt-3 whitespace-pre-line text-slate-600">{b.openingHours}</p>}
            </section>
          )}

          {((b.languages && b.languages.length > 0) || b.structure) && (
            <section>
              <h2 className="flex items-center gap-2 text-xl font-semibold text-brand-navy">
                <Languages className="h-5 w-5 text-brand-teal" aria-hidden="true" />
                About this business
              </h2>
              {b.structure && <p className="mt-3 text-slate-700">Structure: {b.structure}</p>}
              {b.languages && b.languages.length > 0 && (
                <p className="mt-1 text-slate-700">Languages spoken: {b.languages.join(", ")}</p>
              )}
            </section>
          )}

          {b.specialNotes && (
            <section>
              <h2 className="text-xl font-semibold text-brand-navy">Special Notes</h2>
              <p className="mt-3 whitespace-pre-line text-slate-600">{b.specialNotes}</p>
            </section>
          )}

          {b.photos.filter((p) => !p.isLogo).length > 0 && (
            <section>
              <h2 className="text-xl font-semibold text-brand-navy">Photos</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {b.photos
                  .filter((p) => !p.isLogo)
                  .map((p) => (
                    <a key={p.url} href={p.url} target="_blank" rel="noopener" className="block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.thumbUrl ?? p.url}
                        alt={b.name}
                        loading="lazy"
                        width={p.width ?? undefined}
                        height={p.height ?? undefined}
                        className="aspect-square w-full rounded-lg border border-slate-200 object-cover"
                      />
                    </a>
                  ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="rounded-xl border border-slate-200 p-5">
            <h2 className="text-lg font-semibold text-brand-navy">Contact</h2>
            <ul className="mt-3 space-y-3 text-sm">
              {b.phone && (
                <li>
                  <a href={`tel:${b.phone.replace(/\s+/g, "")}`} className={contactLink}>
                    <Phone className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                    {b.phone}
                  </a>
                </li>
              )}
              {secure && (
                <li className="hidden lg:block">
                  <ShieldActions apiBase={publicApiBase()} target="directory" slug={b.slug} signInHref="/account" messagesHref="/account/messages" />
                </li>
              )}
              {wa && (
                <li>
                  <a href={wa} target="_blank" rel="noopener noreferrer" className={contactLink}>
                    <MessageCircle className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                    WhatsApp
                  </a>
                </li>
              )}
              {b.email && (
                <li>
                  <a href={`mailto:${b.email}`} className={`${contactLink} break-all`}>
                    <Mail className="h-4 w-4 shrink-0 text-brand-teal" aria-hidden="true" />
                    {b.email}
                  </a>
                </li>
              )}
              {b.websiteOrSocial && (
                <li>
                  {website ? (
                    <a href={website} target="_blank" rel="nofollow noopener noreferrer" className={`${contactLink} break-all`}>
                      <Globe className="h-4 w-4 shrink-0 text-brand-teal" aria-hidden="true" />
                      {b.websiteOrSocial}
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-2 break-all text-slate-600">
                      <Globe className="h-4 w-4 shrink-0 text-brand-teal" aria-hidden="true" />
                      {b.websiteOrSocial}
                    </span>
                  )}
                </li>
              )}
            </ul>
          </section>

          <section className="rounded-xl border border-slate-200 p-5">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-brand-navy">
              <MapPin className="h-5 w-5 text-brand-teal" aria-hidden="true" />
              Location
            </h2>
            {loc.hidden ? (
              <p className="mt-3 text-sm font-semibold text-slate-800">Location: {loc.area}</p>
            ) : (
              <>
                <p className="mt-3 text-sm text-slate-600">{loc.street}</p>
                <CopyPostcode postcode={loc.postcode} />
              </>
            )}
            {/* Map location (Website Structure doc). A plain link rather than an embedded map, so no third-party map
                loads on the page; home-based listings have no public postcode and get no map link. */}
            {mapUrl && (
              <a
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-teal-dark hover:underline"
              >
                View on map
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            {b.localities.length > 0 && <p className="mt-2 text-sm text-slate-600">{b.localities.map((l) => l.name).join(", ")}</p>}
            <p className="mt-2 text-sm">
              <Link href={`/${b.zone.slug}`} className="font-semibold text-brand-teal-dark hover:underline">
                {b.zone.name}
              </Link>
            </p>
            {(b.servedZones.length > 0 || b.otherAreaText) && (
              <div className="mt-3 border-t border-slate-100 pt-3 text-sm text-slate-600">
                <p className="font-semibold text-slate-800">Also serves</p>
                {b.servedZones.length > 0 && <p className="mt-1">{b.servedZones.map((z) => z.name).join(", ")}</p>}
                {b.otherAreaText && <p className="mt-1">{b.otherAreaText}</p>}
              </div>
            )}
          </section>
        </aside>
      </div>

      <footer className="mt-12 rounded-xl bg-slate-50 p-5 text-sm text-slate-600">
        <p className="font-medium text-slate-800">Information provided by business owner.</p>
        <p className="mt-2">
          The badge above shows the verification status of this listing.{" "}
          <Link href="/verification-policy" className="font-semibold text-brand-teal-dark hover:underline">
            How verification works
          </Link>
          .
        </p>
        <p className="mt-2">Is this your business, or is something wrong? Claim it, or ask us to update or remove it.</p>
        <ListingRequests apiBase={publicApiBase()} slug={b.slug} businessName={b.name} />
      </footer>
    </div>
  );
}
