-- Care extras (blind delivery, gratitude wall, sponsorship pledges) need no new table: the C1 schema already holds them.
-- This migration only adds the four starter sponsor packs from the client document (Section 2.3). Prices are the document's,
-- the targets are placeholders (CLIENT-REVIEW) and an admin can edit both on the Care admin screen.
INSERT INTO "CareSponsorPack" ("id", "category", "title", "pricePence", "target", "active", "sortOrder") VALUES
  ('seed-pack-iftar', 'RAMADAN_IFTAR', 'Ramadan Iftar Pack', 1500, 100, true, 1),
  ('seed-pack-eid', 'EID_FESTIVITY', 'Eid Festivity Share', 2000, 100, true, 2),
  ('seed-pack-winter', 'WINTER_WARMTH', 'Winter Warmth Kit', 2500, 100, true, 3),
  ('seed-pack-student', 'STUDENT_EXAM', 'Student Exam Care Kit', 1000, 100, true, 4)
ON CONFLICT DO NOTHING;
