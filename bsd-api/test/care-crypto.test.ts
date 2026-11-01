import { describe, it, expect, afterEach } from "vitest";
import crypto from "node:crypto";
import { sealJson, openJson, sealBytes, openBytes, parseKey, maskPhone, hashStatusToken, sameHash } from "../src/common/care-crypto.js";

const saved = { key: process.env.CARE_ENC_KEY, env: process.env.NODE_ENV };
afterEach(() => {
  if (saved.key === undefined) delete process.env.CARE_ENC_KEY;
  else process.env.CARE_ENC_KEY = saved.key;
  process.env.NODE_ENV = saved.env;
});

describe("care crypto", () => {
  it("round-trips and uses a fresh iv each time", () => {
    const pii = { name: "Amina Khan", phone: "07700 900123", address: "1 High St" };
    const a = sealJson(pii);
    const b = sealJson(pii);
    expect(openJson(a)).toEqual(pii);
    expect(a.iv.equals(b.iv)).toBe(false);
    expect(a.cipher.equals(b.cipher)).toBe(false);
    expect(a.cipher.toString("utf8")).not.toContain("Amina");
  });

  it("detects tampering with the ciphertext, iv or tag", () => {
    const s = sealBytes(Buffer.from("secret address"));
    const flip = (b: Buffer) => Buffer.concat([Buffer.from([b[0]! ^ 1]), b.subarray(1)]);
    expect(() => openBytes({ ...s, cipher: flip(s.cipher) })).toThrow();
    expect(() => openBytes({ ...s, iv: flip(s.iv) })).toThrow();
    expect(() => openBytes({ ...s, authTag: flip(s.authTag) })).toThrow();
  });

  it("a different key cannot read it", () => {
    process.env.CARE_ENC_KEY = crypto.randomBytes(32).toString("hex");
    const s = sealBytes(Buffer.from("x"));
    process.env.CARE_ENC_KEY = crypto.randomBytes(32).toString("base64");
    expect(() => openBytes(s)).toThrow();
  });

  it("accepts hex or base64 keys of exactly 32 bytes", () => {
    const k = crypto.randomBytes(32);
    expect(parseKey(k.toString("hex"))?.equals(k)).toBe(true);
    expect(parseKey(k.toString("base64"))?.equals(k)).toBe(true);
    expect(parseKey(crypto.randomBytes(16).toString("hex"))).toBeNull();
    expect(parseKey(undefined)).toBeNull();
  });

  it("fails closed in production without a key, and on a malformed key anywhere", () => {
    delete process.env.CARE_ENC_KEY;
    process.env.NODE_ENV = "production";
    expect(() => sealBytes(Buffer.from("x"))).toThrow(/CARE_ENC_KEY/);
    process.env.NODE_ENV = "test";
    process.env.CARE_ENC_KEY = "too-short";
    expect(() => sealBytes(Buffer.from("x"))).toThrow(/CARE_ENC_KEY/);
  });

  it("masks phones and compares token hashes", () => {
    expect(maskPhone("+44 7700 900890")).toBe("••• ••• •890");
    expect(sameHash(hashStatusToken("abc"), hashStatusToken("abc"))).toBe(true);
    expect(sameHash(hashStatusToken("abc"), hashStatusToken("abd"))).toBe(false);
  });
});
