import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { boot, DEV, type Ctx } from "./helpers/pass.js";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 240_000 });

// X1. The pass and the scanner reply carry the member's badge, STUDENT only for a verified student.

let c: Ctx;
beforeAll(async () => {
  c = await boot();
});
afterAll(async () => {
  await c?.close();
});

describe("pass badge", () => {
  it("is MEMBER by default and STUDENT once the student badge is given, on the pass and on the scan", async () => {
    const h = await c.holder();
    const s = await c.shop();
    const scan = (token: string) => c.call("POST", "/pass/verify", { cookie: s.owner.cookie, xff: `10.1.${Math.floor(Math.random() * 200)}.9`, body: { businessId: s.biz.id, type: "qr", token } });

    expect((await c.call("GET", "/pass/me", { cookie: h.cookie })).body.badge).toBe("MEMBER");
    expect((await scan(h.token)).body.member.badge).toBe("MEMBER");

    await c.prisma.userBadge.create({ data: { userId: h.id, badge: "STUDENT" } });
    expect((await c.call("GET", "/pass/me", { cookie: h.cookie })).body.badge).toBe("STUDENT");
    // A second scan of the same pass at the same shop is a duplicate, so check the badge on a fresh holder instead.
    const h2 = await c.holder();
    await c.prisma.userBadge.create({ data: { userId: h2.id, badge: "STUDENT" } });
    const r = await scan(h2.token);
    expect(r.body.valid).toBe(true);
    expect(r.body.member.badge).toBe("STUDENT");
    void DEV;
  });
});
