import { describe, expect, it } from "vitest";
import { GRATITUDE, categoryLabel } from "./care-extras";

describe("care extras copy", () => {
  it("labels packages like the client document and falls back to the key", () => {
    expect(categoryLabel("STUDENT_EXAM")).toBe("Student Exam & Energy Kit");
    expect(categoryLabel("OTHER")).toBe("OTHER");
  });
  it("keeps the anonymity promise in the wall copy", () => expect(GRATITUDE.badge).toContain("100% Anonymous"));
});
