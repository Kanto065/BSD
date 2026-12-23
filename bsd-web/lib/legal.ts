// Policy hubs (H2): /legal, /terms, /governance. The client document lists the headings of each hub but gives no body text,
// except the statutory notices (in lib/hub.ts). Everything below is plain draft wording of what the platform does, built only
// from facts stated elsewhere in the document. CLIENT-REVIEW: every section needs the client's or a solicitor's sign off
// before launch.

export type PolicySection = { id: string; title: string; body: string[] };
export type PolicyHub = { path: string; title: string; lead: string; sections: PolicySection[] };

export const DRAFT_NOTE = "CLIENT-REVIEW: this is draft wording that describes how BayConnect works. It is not legal advice and will be replaced by the approved text.";

export const LEGAL_HUB: PolicyHub = {
  path: "/legal",
  title: "Legal & Privacy Hub",
  lead: "Terms, GDPR, Cookie Policy and Legal Disclaimer.",
  sections: [
    { id: "terms", title: "Terms", body: ["BayConnect is a free community platform for South Wales. It does not take payments and does not charge commission.", "You must give true information and respect other members. Posts that break the community rules can be removed by a moderator, with a reason given to you.", "The Community & Platform Terms Hub covers Marketplace, Housing, Ride Share and Privilege Pass in more detail."] },
    { id: "gdpr", title: "GDPR and your data", body: ["We keep only what each service needs. Verification documents such as IDs and proof of address are permanently purged within 24 hours after verification.", "Community Care requests are encrypted, and volunteers see only a ticket number and a postcode zone.", "You can delete your account at any time from your profile."] },
    { id: "cookies", title: "Cookie Policy", body: ["BayConnect uses one sign-in cookie that is needed to keep you signed in. Settings such as Data Saver and your checklist ticks are stored in your own browser.", "We do not use advertising cookies."] },
    { id: "disclaimer", title: "Legal Disclaimer", body: ["BayConnect gives community signposting only. It is not an immigration adviser, a solicitor, a visa agency, an insurer or a representative of any High Commission. See the statutory notices below."] },
  ],
};

export const TERMS_HUB: PolicyHub = {
  path: "/terms",
  title: "Community & Platform Terms Hub",
  lead: "Marketplace, Housing, Ride Disclaimers and Privilege Pass.",
  sections: [
    { id: "marketplace", title: "Marketplace", body: ["BayConnect is a neutral platform and holds no liability for transactions, payments, item condition, quality or returns. Buyers and sellers agree terms between themselves."] },
    { id: "housing", title: "Housing", body: ["Listings are posted by members. Never pay a deposit or rent before you have viewed a property and checked who owns it. Public pages show the postcode district only."] },
    { id: "ride", title: "Ride Share (Section 9)", body: ["Section 9: ride sharing is strictly non-commercial cost sharing for fuel and tolls only. The system sets a maximum price per seat and no driver may ask for more.", "Drivers accept full liability for their vehicle tax, MOT and insurance. Passengers accept liability for their belongings. Solo unaccompanied parcels are prohibited.", "Ride Share is not covered by BayConnect insurance."] },
    { id: "pass", title: "Privilege Pass", body: ["The Pass gives discounts at partner businesses. Offers are set by the partner and can change or end. A Pass may not be shared."] },
    // CLIENT-REVIEW: the two sections below are ours. The Events document names the policies without giving their text.
    { id: "events", title: "Event Terms", body: ["Hosting is free. The organiser is responsible for the event, the venue, its insurance and any licence it needs. BayConnect checks new events before they appear and can remove one that is misleading or unsafe."] },
    { id: "ticketing", title: "Ticketing Terms", body: ["Tickets are free to book on BayConnect. Any price shown is paid to the organiser directly, so refunds are agreed with the organiser. A live ticket QR changes every 30 seconds and each ticket checks in once.", "Cancel a ticket you cannot use so that someone else can have the place."] },
  ],
};

export const GOVERNANCE_HUB: PolicyHub = {
  path: "/governance",
  title: "Governance & Trust Hub",
  lead: "CIC Roadmap, Merchant Rules, Safeguarding, Dispute Resolution and Volunteering Rules.",
  sections: [
    { id: "cic", title: "CIC Roadmap", body: ["BayConnect is a non-profit community initiative. CIC incorporation is in progress."] }, // CLIENT-REVIEW: in progress vs registered
    { id: "merchants", title: "Merchant Rules", body: ["Partners must be genuine local businesses or services, give accurate details and honour the offers they publish."] },
    { id: "safeguarding", title: "Safeguarding", body: ["Care requests go only to designated safeguarding staff. Volunteers receive a ticket number and a postcode zone, never a name.", "Anyone worried about a child or an adult at risk should call 999 in an emergency or NHS 111 for urgent advice."] }, // CLIENT-REVIEW: Safeguarding Lead name and DBS process not supplied
    // CLIENT-REVIEW: ours. The Voice document names Community Standards and a Moderation Policy without giving their text.
    { id: "standards", title: "Community Standards & Moderation Policy", body: ["Be respectful, stay on topic and do not post private details, spam or anything unlawful.", "Members can report any post or answer. A moderator reads every report and can hide, edit or remove a post. Lost and found posts, petitions and local alerts are checked by a moderator."] },
    { id: "disputes", title: "Dispute Resolution", body: ["If something goes wrong, contact the Helpdesk with the reference of the post. A moderator reviews it and replies with the outcome."] },
    { id: "volunteering", title: "Volunteering Rules", body: ["Volunteering on the Impact Hub is flexible and carries no contractual hours or mandatory shifts. Term-time student work is capped at 20 hours a week, and the Hub warns you at 17 hours and locks new field tasks at 19.5 hours."] },
  ],
};
