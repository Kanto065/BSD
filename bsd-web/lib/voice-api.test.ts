import { describe, it, expect } from "vitest";
import { FAQ, CATEGORIES, milestoneState, progressLine, timeAgo, whatsappShare } from "./voice-api";

describe("voice client helpers", () => {
  it("builds the WhatsApp text with the server reference", () => {
    expect(whatsappShare("https://bayconnect.uk/community-voice/q/8842", 8842)).toBe(
      "Hi, check this helpful local discussion on BayConnect Community Voice: https://bayconnect.uk/community-voice/q/8842 Ref: #BC-VOICE-8842"
    );
  });
  it("progress goes to the next milestone, not the document example", () => {
    expect(progressLine(milestoneState(178))).toEqual({ bar: "178 / 500 Signatures (19%)", need: "322 Signatures needed for the next milestone" });
    expect(milestoneState(99).next).toBe(100);
    expect(milestoneState(1000).next).toBeNull();
  });
  it("FAQ answer 5 names moderator review and not AI", () => {
    expect(FAQ).toHaveLength(6);
    expect(FAQ[4]!.a).toContain("moderator review");
    expect(JSON.stringify(FAQ)).not.toMatch(/\bAI\b/);
  });
  it("has the ten categories and readable ages", () => {
    expect(CATEGORIES).toHaveLength(10);
    expect(timeAgo(new Date(Date.now() - 15 * 60_000).toISOString())).toBe("15 mins ago");
  });
});

describe("voice extras copy", () => {
  it("every sub-module chip links somewhere real", async () => {
    const { SUBMODULES, FEED, LOST_FOUND } = await import("./voice-api");
    expect((SUBMODULES as readonly { href: string }[]).every((s) => s.href !== "#")).toBe(true);
    expect(FEED.areas).toContain("SA1");
    expect(LOST_FOUND.masking).toMatch(/BRP/);
  });
});
