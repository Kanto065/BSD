import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Clock, ExternalLink, Globe, Languages, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ArrowRight, Building2, Crown } from "lucide-react";
import BusinessCard from "@/components/BusinessCard";
import Crumbs from "@/components/Crumbs";
import ProfileMap from "@/components/ProfileMap";
import SnapRow from "@/components/SnapRow";
import ShimmerImage from "@/components/market/ShimmerImage";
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
  // The first photo that is not the logo is the banner.
  const photos = b.photos.filter((p) => !p.isLogo);
  const cover = photos[0];
  const socials = Object.entries(b.socials ?? {}).filter((s): s is [string, string] => !!s[1]);
  const quickAction = "press inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold";
  const quiet = `${quickAction} border border-slate-300 bg-white text-brand-navy hover:border-brand-blue`;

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
    ...(website || socials.length ? { sameAs: [...(website ? [website] : []), ...socials.map(([, u]) => u)] } : {}),
  };

  const contactLink = "inline-flex items-center gap-2 font-semibold text-brand-navy hover:text-brand-blue hover:underline";

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <script
        type="application/ld+json"
        // "<" is escaped so no text in a listing can close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Crumbs items={[{ label: "Home", href: "/" }, { label: "Categories", href: "/categories" }, { label: b.category.name, href: `/categories/${b.category.slug}` }, { label: b.name }]} />

      {cover && (
        <div className="relative mt-3 aspect-[5/2] overflow-hidden rounded-2xl bg-slate-100 sm:aspect-[4/1]">
          <ShimmerImage src={cover.url} width={cover.width ?? undefined} height={cover.height ?? undefined} className="h-full w-full object-cover" />
        </div>
      )}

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
        <div className="flex flex-wrap gap-2">
          <VerificationBadge status={b.verificationStatus} />
          {b.offer && <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-950 ring-1 ring-inset ring-amber-700/30"><Crown className="h-4 w-4" aria-hidden="true" />Privilege Partner</span>}
        </div>
      </header>

      {/* One row of actions on every screen. A listing in Secure Privacy Mode gets the message buttons instead of numbers. */}
      {secure && (
        <div className="mt-6">
          <ShieldActions apiBase={publicApiBase()} target="directory" slug={b.slug} signInHref="/account" messagesHref="/account/messages" />
        </div>
      )}
      <div className="mt-6 flex flex-wrap items-start gap-2">
        {b.phone && (
          <a href={`tel:${b.phone.replace(/\s+/g, "")}`} className={`${quickAction} bg-brand-blue text-white hover:bg-brand-navy`}>
            <Phone className="h-4 w-4" aria-hidden="true" />
            Call Now
          </a>
        )}
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className={`${quickAction} bg-green-700 text-white hover:bg-green-800`}>
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Direct WhatsApp
          </a>
        )}
        {website && (
          <a href={website} target="_blank" rel="nofollow noopener noreferrer" className={quiet}>
            <Globe className="h-4 w-4" aria-hidden="true" />
            Visit Website
          </a>
        )}
        {mapUrl && (
          <a href={mapUrl} target="_blank" rel="noopener noreferrer" className={quiet}>
            <MapPin className="h-4 w-4" aria-hidden="true" />
            Get Directions
          </a>
        )}
        <SaveShare slug={b.slug} name={b.name} apiBase={publicApiBase()} />
      </div>

      <a href="#claim" className="mt-2 inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-brand-blue hover:underline">
        <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        Is this your business? Claim it now to edit details & add offers
        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      </a>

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
              <ul role="list" className="mt-3 flex flex-wrap gap-2">
                {b.servicesOffered.map((s) => (
                  <li key={s}>
                    <Link href={`/search?q=${encodeURIComponent(s)}`} className="press inline-flex min-h-12 items-center rounded-full border border-slate-300 px-4 text-sm font-medium text-brand-navy hover:border-brand-blue">{s}</Link>
                  </li>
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

          {(b.languages?.length || b.structure || b.paymentMethods?.length || b.amenities?.length) ? (
            <section>
              <h2 className="flex items-center gap-2 text-xl font-semibold text-brand-navy">
                <Languages className="h-5 w-5 text-brand-teal" aria-hidden="true" />
                About this business
              </h2>
              {b.structure && <p className="mt-3 text-slate-700">Structure: {b.structure}</p>}
              {b.languages && b.languages.length > 0 && (
                <p className="mt-1 text-slate-700">Languages spoken: {b.languages.join(", ")}</p>
              )}
              {!!b.paymentMethods?.length && <p className="mt-1 text-slate-700">Payment methods: {b.paymentMethods.join(", ")}</p>}
              {!!b.amenities?.length && <p className="mt-1 text-slate-700">Amenities: {b.amenities.join(", ")}</p>}
            </section>
          ) : null}

          {b.specialNotes && (
            <section>
              <h2 className="text-xl font-semibold text-brand-navy">Special Notes</h2>
              <p className="mt-3 whitespace-pre-line text-slate-600">{b.specialNotes}</p>
            </section>
          )}

          {photos.length > 1 && (
            <section>
              <h2 className="text-xl font-semibold text-brand-navy">Photos</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos
                  .map((p) => (
                    <a key={p.url} href={p.url} target="_blank" rel="noopener" className="relative block overflow-hidden rounded-lg border border-slate-200">
                      <ShimmerImage
                        src={p.thumbUrl ?? p.url}
                        alt={b.name}
                        width={p.width ?? undefined}
                        height={p.height ?? undefined}
                        className="aspect-square w-full object-cover"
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
              {socials.map(([k, url]) => (
                <li key={k}>
                  <a href={url} target="_blank" rel="nofollow noopener noreferrer" className={contactLink}>
                    <ExternalLink className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                    {{ facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok" }[k]}
                  </a>
                </li>
              ))}
              {secure && <li className="text-slate-700">Contact details are private. Use Send Secure Message above.</li>}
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
            {/* A home-based listing has no public postcode, so it gets no map at all. */}
            {mapUrl && <ProfileMap apiBase={publicApiBase()} slug={b.slug} category={b.category.slug} />}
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

      {!!b.branches?.length && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold text-brand-navy">Other branches</h2>
          <ul role="list" className="mt-3 flex flex-wrap gap-2">
            {b.branches.map((x) => (
              <li key={x.slug}><Link href={`/businesses/${x.slug}`} className={quiet}><MapPin className="h-4 w-4" aria-hidden="true" />{x.name}{x.area ? `, ${x.area}` : ""}</Link></li>
            ))}
          </ul>
        </section>
      )}
      {!!b.related?.length && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold text-brand-navy">Related businesses</h2>
          <div className="mt-4">
            <SnapRow columns="sm:grid-cols-2">{b.related.map((x) => <BusinessCard key={x.slug} business={x} />)}</SnapRow>
          </div>
        </section>
      )}

      <footer id="claim" className="mt-12 scroll-mt-24 rounded-xl bg-slate-50 p-5 text-sm text-slate-600">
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
