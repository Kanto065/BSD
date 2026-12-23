// The self-help guides of the Jobs document, Section 5 (b), and the "Term vs. Vacation Guide" of Section 2.5.
// CLIENT-REVIEW: the document gives the titles only, the text is ours. Fees are left to the official page because they change.

export type JobGuide = { slug: string; title: string; summary: string; steps: { title: string; text: string }[]; links: { label: string; href: string }[]; notice?: string };

export const JOB_GUIDES: JobGuide[] = [
  {
    slug: "care-certificate-dbs",
    title: "How to get free Care Certificate & DBS",
    summary: "What care employers in Wales ask for, and who pays for it.",
    steps: [
      { title: "Apply for the care job first", text: "You do not need a certificate before you apply. A care employer trains new staff during induction and should not charge you for it." },
      { title: "Know the Welsh name", text: "The Care Certificate is the induction standard in England. Wales uses the All Wales Induction Framework for Health and Social Care, run by Social Care Wales. Ask the employer which one they follow." },
      { title: "Let the employer start the DBS check", text: "Care work needs an enhanced DBS check. You cannot order an enhanced check for yourself. The employer applies and you show your identity documents. The check is free for volunteers." },
      { title: "Keep it up to date", text: "Join the DBS Update Service soon after you get the certificate, so the next employer can check it online with your permission." },
    ],
    links: [
      { label: "Social Care Wales", href: "https://socialcare.wales" },
      { label: "DBS checks on GOV.UK", href: "https://www.gov.uk/government/organisations/disclosure-and-barring-service" },
    ],
  },
  {
    slug: "driving-theory-dvla",
    title: "UK Driving Theory Test & DVLA process",
    summary: "From a provisional licence to booking your practical test.",
    steps: [
      { title: "Get a provisional licence", text: "Apply to DVLA on GOV.UK. You need proof of identity and the addresses where you lived in the last 3 years." },
      { title: "Learn the rules", text: "Study The Highway Code, Know your traffic signs and the official guide to driving. Free practice questions are on GOV.UK." },
      { title: "Book the theory test on GOV.UK only", text: "Other websites charge extra for the same booking. The car test has 50 multiple-choice questions and a hazard perception part, and you must pass both on the same visit." },
      { title: "Book the practical test", text: "A theory pass lasts 2 years. If you do not pass the practical test in that time, you take the theory test again." },
      { title: "If you hold a licence from another country", text: "How long you can drive on it depends on where it was issued. Check your own case on GOV.UK before you drive." },
    ],
    links: [
      { label: "Learn to drive step by step, GOV.UK", href: "https://www.gov.uk/learn-to-drive-a-car" },
      { label: "Driving on a non-GB licence, GOV.UK", href: "https://www.gov.uk/driving-nongb-licence" },
    ],
  },
  {
    slug: "esol-gcse-gower-college",
    title: "ESOL & GCSE free classes at Gower College",
    summary: "How to ask for an English or GCSE place at Gower College Swansea.",
    steps: [
      { title: "Contact the college", text: "Tell them if you want ESOL (English for speakers of other languages) or GCSE English or Maths. Places open at set times of the year, so ask early." },
      { title: "Take the level check", text: "The college checks your level first, so you join the right class. It is not a pass or fail exam." },
      { title: "Ask if your place is free", text: "Many adult classes are free or subsidised. It depends on your age, your residence status and your income, and the college decides." },
      { title: "Take your papers", text: "Bring proof of identity, proof of address and your visa status if you have one." },
    ],
    links: [{ label: "Gower College Swansea", href: "https://www.gcs.ac.uk" }],
    notice: "BayConnect is a signposting service. The college handles enrolment, fees and eligibility.",
  },
  {
    slug: "term-vs-vacation",
    title: "Term vs. Vacation Guide",
    summary: "When the weekly work limit on a student visa applies.",
    steps: [
      { title: "Read your own limit", text: "Your limit is written in your visa conditions. For most degree students it is 20 hours a week in term time. Some courses have a lower limit and some do not allow work." },
      { title: "Count every job", text: "A week runs from Monday to Sunday. The limit covers all your paid and unpaid work together, and you cannot average it over several weeks." },
      { title: "Know your term dates", text: "Vacation means the official breaks of your own course. Ask your university for the dates in writing. Master's students often work on a dissertation in summer, and that can still be term time." },
      { title: "Some work is never allowed", text: "A student visa does not allow self-employment, so check before you take delivery app or freelance work." },
      { title: "Ask before you accept extra hours", text: "Your university's international student team can check your case for free." },
    ],
    links: [{ label: "Student visa, GOV.UK", href: "https://www.gov.uk/student-visa" }],
    notice: "This is general information, not immigration advice. Your visa conditions and your university decide.",
  },
];
