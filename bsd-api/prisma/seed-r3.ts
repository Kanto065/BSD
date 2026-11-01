import type { Prisma } from "@prisma/client";

// Starter rows for Resources (MOD-009) and Travel (MOD-010). Created once and never overwritten, so admin edits stay.
// CLIENT-REVIEW: the client document gives the drop-in places but no weekdays or times, and gives example coach and train
// times only. Times stay empty (shown as "to be confirmed") until the client supplies them, and the timetable rows below are
// the document's examples for an admin to verify.

type Tx = Prisma.TransactionClient;

const DROP_INS = [
  { name: "SASS (Swansea Asylum Seekers Support)", location: "St Mark's Church, Uplands", district: "SA2", services: "Open drop-in, hot drinks, friendly advice and community support." },
  { name: "EYST (Ethnic Youth Support Team)", location: "Bryn Y Mor Rd", district: "SA1", services: "BAME family and youth advice, legal signposting and advocacy." },
  { name: "Manselton Community Drop-In", location: "Manselton Area", district: "SA5", services: "Local warm space, free tea and coffee, and neighbourly connection." },
];

const ROUTES = [
  {
    origin: "Swansea Central (SA1)", destination: "London Heathrow Airport (T2, T3, T5)", mode: "COACH", operator: "National Express", service: "508 / 201",
    departures: "06:15, 08:30, 11:45", durationMin: 230, farePence: 2475,
    note: "Example times and fare from the client document, to be verified. Baggage: 1 large suitcase + 1 handbag. Young Person Coachcard takes a third off.",
    bookUrl: "https://www.nationalexpress.com/", sortOrder: 0,
  },
  {
    origin: "Swansea (SA1)", destination: "London Paddington, then Heathrow by Elizabeth Line", mode: "TRAIN", operator: "Great Western Railway", service: "Swansea to London Paddington",
    departures: "06:28, 07:28", durationMin: 175, farePence: null,
    note: "Example times from the client document, to be verified. Book Swansea to Cardiff and Cardiff to London separately for possible savings. Delay Repay may apply.",
    bookUrl: "https://www.gwr.com/", sortOrder: 1,
  },
];

export async function seedResourcesTravel(tx: Tx) {
  for (const [i, d] of DROP_INS.entries()) await tx.dropInSession.upsert({ where: { name: d.name }, update: {}, create: { ...d, sortOrder: i } });
  if ((await tx.transitRoute.count()) === 0) await tx.transitRoute.createMany({ data: ROUTES });
  await tx.resourceItem.upsert({
    where: { slug: "welcome-swansea-cheat-sheet" },
    update: {},
    create: {
      kind: "DOWNLOAD", slug: "welcome-swansea-cheat-sheet", title: "Welcome Swansea Cheat-Sheet",
      summary: "A one page guide for newcomers that you can save or print and use without mobile data.", fileUrl: "/travel/cheat-sheet", sortOrder: 0,
    },
  });
}
