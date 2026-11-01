import { CarePage } from "@/components/care/ui";

export const metadata = { title: "Privacy Notice | BayConnect Care" };

// Sections 1 to 5 are the client's statutory notice, word for word.
// CLIENT-REVIEW: the notice names "BayConnect Community Interest Company" as data controller, but the footer of every
// page says "CIC Incorporation in Progress". The two cannot both be true until the CIC is registered. Confirm the
// controller's legal name with the client before launch.
export default function Page() {
  return (
    <CarePage title="Privacy Notice: BayConnect Community Care & Festivity Hub">
      <p className="text-sm text-slate-700">Last Updated: October 2026 | Data Controller: BayConnect Community Interest Company</p>
      <p className="text-sm text-slate-700">Service Area: South Wales, UK (Swansea, Neath Port Talbot, Carmarthenshire — SA1 to SA34)</p>
      <p className="text-sm text-slate-700">Contact Email: <a className="font-semibold text-top-bar underline" href="mailto:privacy@bayconnect.uk">privacy@bayconnect.uk</a></p>

      <div className="mt-6 space-y-6 text-slate-800">
        <section>
          <h2 className="font-heading text-lg font-bold text-navy-shell">1. OUR COMMITMENT TO YOUR PRIVACY &amp; DIGNITY</h2>
          <p className="mt-2">At BayConnect CIC, we believe receiving community support should always be dignified, private, and free from embarrassment. The Community Care &amp; Support Hub operates on a Confidentiality-First principle. We process your personal information with strict security standards under the UK GDPR and the Data Protection Act 2018.</p>
        </section>
        <section>
          <h2 className="font-heading text-lg font-bold text-navy-shell">2. WHAT INFORMATION WE COLLECT &amp; LEGAL BASIS</h2>
          <p className="mt-2">We collect minimal details: Contact Name, Phone Number, Full Address/Postcode Zone, Household Size, and Dietary Notes.</p>
          <ul className="mt-2 list-disc pl-5"><li>Legal Basis (UK GDPR Article 6): Consent (Article 6(1)(a)) and Legitimate Interests (Article 6(1)(f)) to provide vital community care as a registered CIC.</li></ul>
        </section>
        <section>
          <h2 className="font-heading text-lg font-bold text-navy-shell">3. DATA ENCRYPTION &amp; ACCESS RESTRICTION</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Encryption: In-transit (TLS 1.3) and At-Rest Column-Level Encryption (AES-256-GCM).</li>
            <li>Restricted Access: Visible ONLY to the Designated Safeguarding Lead. Field volunteers receive tokenized tickets with masked PII.</li>
          </ul>
        </section>
        <section>
          <h2 className="font-heading text-lg font-bold text-navy-shell">4. AUTOMATED PURGING &amp; RETENTION</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Identifiable details are scrubbed and anonymized 30 days after campaign completion.</li>
            <li>Uploaded verification documents are permanently purged within 24 hours.</li>
          </ul>
        </section>
        <section>
          <h2 className="font-heading text-lg font-bold text-navy-shell">5. YOUR RIGHTS (UK GDPR ARTICLES 15-21)</h2>
          <p className="mt-2">You hold the Right to Access, Rectify, or Request Permanent Erasure (&quot;Right to be Forgotten&quot;) of your record at any time by emailing <a className="font-semibold text-top-bar underline" href="mailto:privacy@bayconnect.uk">privacy@bayconnect.uk</a>.</p>
        </section>
      </div>
    </CarePage>
  );
}
