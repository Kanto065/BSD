import { CarePage } from "@/components/care/ui";

export const metadata = { title: "Data Security Protocol | BayConnect Care" };

// Section 4 of the client's document. CLIENT-REVIEW changes, all to keep the page true to what is built:
//  - the document says the browser encrypts with an AES-256 envelope and the Level 1 row says "E2EE". We encrypt on the
//    server when the request arrives and nothing is end-to-end, so those words are not used here.
//  - proxy calling is not built, so it is not described as live.
const classes = [
  { t: "Personally Identifiable Info (PII)", d: "Real Name, Phone, Exact House Address. Encrypted via AES-256-GCM. Visible ONLY to Super Admin / Safeguarding Lead." },
  { t: "Anonymized Logistics Data", d: "Postcode Outward Code (e.g., SA1 2), Package Type, Household Size. Visible to Area Logistics Coordinators." },
  { t: "Public Analytics Data", d: 'Aggregate Zone Stats (e.g., "50 Packs Delivered in SA1 Zone"). Visible to Public and Sponsors.' },
];
const rbac = [
  { l: "Level 1", r: "Super Admin / Safeguarding Lead", s: "Decrypted PII (Name, Exact Address, Phone), opened one request at a time with a password check and recorded in an audit log." },
  { l: "Level 2", r: "Area Logistics Coordinator", s: "Postcode Outward Code (SA1, SA2), package type and request status." },
  { l: "Level 3", r: "Field Delivery Volunteer", s: "Tokenized Ticket (#HD-104), postcode zone, a temporary map pin during the delivery window, and a masked contact." },
  { l: "Level 4", r: "Sponsors & Public Visitors", s: 'Zero PII Access. Views anonymized aggregate counters only ("45/100 Funded").' },
];

export default function Page() {
  return (
    <CarePage title="Confidential Data Security Protocol" lead="How the Community Care & Support Hub protects requests, and who can see what.">
      <h2 className="font-heading text-xl font-bold text-navy-shell">Data classification and encryption</h2>
      <p className="mt-2 text-slate-800">Your request travels over HTTPS (TLS). When it arrives, your name, phone number and address are encrypted with AES-256-GCM before they are stored, and they are never written to logs. The key is held on the server, not in the database.</p>
      <ol role="list" className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4">
        {["Confidential submission from your browser", "HTTPS TLS pipeline", "Encrypted database columns", "Safeguarding vault, opened by a lead with a password"].map((x, i) => (
          <li key={x} className="rounded-xl border border-slate-200 bg-white p-3 text-sm font-semibold text-navy-shell"><span className="block text-teal-800">{i + 1}</span>{x}</li>
        ))}
      </ol>
      <ul role="list" className="mt-3 space-y-2">
        {classes.map((c) => <li key={c.t} className="rounded-xl border border-slate-200 bg-white p-3"><p className="font-semibold">{c.t}</p><p className="text-sm text-slate-700">{c.d}</p></li>)}
      </ul>

      <h2 className="mt-8 font-heading text-xl font-bold text-navy-shell">Role-based access</h2>
      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold text-slate-700"><tr><th className="p-3">Access Level</th><th className="p-3">Role</th><th className="p-3">Visible Data Scope</th></tr></thead>
          <tbody>{rbac.map((r) => <tr key={r.l} className="border-t border-slate-200 align-top"><td className="p-3 font-semibold">{r.l}</td><td className="p-3">{r.r}</td><td className="p-3">{r.s}</td></tr>)}</tbody>
        </table>
      </div>

      <h2 className="mt-8 font-heading text-xl font-bold text-navy-shell">Discreet delivery</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-800">
        <li>Volunteers see a tokenized ticket (for example TICKET #HD-104 - SA1 Zone), never the recipient&apos;s name.</li>
        <li>The map pin shows only during the delivery window and disappears within 15 minutes of &quot;Mark as Delivered&quot;.</li>
        <li>All packs are supplied in neutral canvas bags. Nothing on the box says Relief, Charity or Aid.</li>
        <li>Identifiable details are scrubbed 30 days after a request is closed, and verification files are purged within 24 hours.</li>
      </ul>
      <p className="mt-6 text-sm text-slate-700">The full notice is on the <a href="/care/privacy" className="font-semibold text-top-bar underline">privacy page</a>.</p>
    </CarePage>
  );
}
