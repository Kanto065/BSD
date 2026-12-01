import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { boot, type Ctx } from "./helpers/pass.js";
import { notify, replyTitle } from "../src/common/notify.js";

vi.setConfig({ testTimeout: 90_000, hookTimeout: 240_000 });

describe("notify helper", () => {
  it("never throws and skips a missing member", async () => {
    const warn = vi.fn();
    const broken = { notification: { create: () => Promise.reject(new Error("db down")) } } as never;
    await expect(notify(broken, "u1", { group: "CARE_SOS", title: "t", body: "b" }, { warn })).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledOnce();
    const create = vi.fn();
    await notify({ notification: { create } } as never, null, { group: "CARE_SOS", title: "t", body: "b" });
    expect(create).not.toHaveBeenCalled();
  });
  it("titles a reply", () => {
    expect(replyTitle("approve")).toBe("Contact request approved");
    expect(replyTitle("decline")).toBe("Contact request declined");
    expect(replyTitle()).toBe("New reply to your message");
  });
});

let c: Ctx;
beforeAll(async () => {
  c = await boot();
});
afterAll(async () => {
  await c?.close();
});

describe("My BayConnect API", () => {
  it("writes bell notifications from Privacy Shield messages and a pass scan, and marks them read", async () => {
    const { biz, owner } = await c.shop("ACTIVE", { communicationMode: "PRIVACY_SECURE" });
    const seeker = await c.user("Seeker");
    expect((await c.call("GET", "/me/notifications")).status).toBe(401);

    const sent = await c.call("POST", `/shield/directory/${biz.slug}/messages`, { cookie: seeker.cookie, body: { kind: "CONTACT_REQUEST", body: "May I have your number?" } });
    expect(sent.status).toBe(201);
    const ownerBell = await c.call("GET", "/me/notifications", { cookie: owner.cookie });
    expect(ownerBell.body.unread).toBe(1);
    expect(ownerBell.body.items[0]).toMatchObject({ group: "HOUSING_MARKET", title: "New contact request" });

    await c.call("POST", `/shield/messages/${sent.body.message.id}/decide`, { cookie: owner.cookie, body: { decision: "approve" } });
    const seekerBell = await c.call("GET", "/me/notifications", { cookie: seeker.cookie });
    expect(seekerBell.body.items[0].title).toBe("Contact request approved");

    // A pass scan tells the holder.
    const holder = await c.holder();
    const scan = await c.call("POST", "/pass/verify", { cookie: owner.cookie, body: { businessId: biz.id, type: "qr", token: holder.token } });
    expect(scan.body.valid).toBe(true);
    const hb = await c.call("GET", "/me/notifications", { cookie: holder.cookie });
    expect(hb.body.items[0]).toMatchObject({ group: "PASS_DEALS", title: "Offer redeemed" });

    // Marking read is per member.
    const one = await c.call("POST", "/me/notifications/read", { cookie: owner.cookie, body: { ids: [seekerBell.body.items[0].id] } });
    expect(one.body.unread).toBe(1); // someone else's id changes nothing
    expect((await c.call("POST", "/me/notifications/read", { cookie: owner.cookie, body: {} })).body.unread).toBe(0);
    expect((await c.call("GET", "/me/notifications", { cookie: seeker.cookie })).body.unread).toBe(1);
  });

  it("saves, syncs and removes items, and refuses unsafe links", async () => {
    const m = await c.user();
    const item = { module: "directory", refId: "cafe-1", title: "Cafe One", href: "https://bsd.wales/businesses/cafe-1" };
    expect((await c.call("PUT", "/me/saved", { cookie: m.cookie, body: { ...item, href: "javascript:alert(1)" } })).status).toBe(400);
    expect((await c.call("PUT", "/me/saved", { cookie: m.cookie, body: { ...item, href: "//evil.example" } })).status).toBe(400);
    expect((await c.call("PUT", "/me/saved", { cookie: m.cookie, body: { ...item, module: "nope" } })).status).toBe(400);
    expect((await c.call("PUT", "/me/saved", { cookie: m.cookie, body: item })).status).toBe(200);
    const sync = await c.call("POST", "/me/saved/sync", { cookie: m.cookie, body: { items: [item, { ...item, refId: "cafe-2", title: "Cafe Two", href: "/x" }] } });
    expect(sync.body.added).toBe(1);
    const list = await c.call("GET", "/me/saved", { cookie: m.cookie });
    expect(list.body.items.map((i: { refId: string }) => i.refId).sort()).toEqual(["cafe-1", "cafe-2"]);
    expect(Array.isArray(list.body.alerts)).toBe(true);
    expect((await c.call("GET", "/me/summary", { cookie: m.cookie })).body).toMatchObject({ saved: 2, unread: 0, applications: 0, messages: 0, pass: null });
    await c.call("DELETE", "/me/saved/directory/cafe-1", { cookie: m.cookie });
    expect((await c.call("GET", "/me/saved", { cookie: m.cookie })).body.items).toHaveLength(1);
    // Another member sees nothing.
    const other = await c.user();
    expect((await c.call("GET", "/me/saved", { cookie: other.cookie })).body.items).toHaveLength(0);
  });

  it("stores notification settings and lists postings and inbox", async () => {
    const m = await c.user();
    expect((await c.call("GET", "/me/settings", { cookie: m.cookie })).body).toEqual({ notifyEmail: [], notifyPush: [] });
    expect((await c.call("PUT", "/me/settings", { cookie: m.cookie, body: { notifyEmail: ["BAD"], notifyPush: [] } })).status).toBe(400);
    const put = await c.call("PUT", "/me/settings", { cookie: m.cookie, body: { notifyEmail: ["CARE_SOS", "CARE_SOS"], notifyPush: ["PASS_DEALS"] } });
    expect(put.body).toEqual({ notifyEmail: ["CARE_SOS"], notifyPush: ["PASS_DEALS"] });
    expect((await c.call("GET", "/me/postings", { cookie: m.cookie })).body.items).toEqual([]);
    expect((await c.call("GET", "/me/inbox", { cookie: m.cookie })).body).toEqual({ applications: [], messages: [] });
  });
});
