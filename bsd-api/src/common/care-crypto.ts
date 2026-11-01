import crypto from "node:crypto";

// MOD-013 Community Care: AES-256-GCM for the few fields that identify a person (name, phone, address, map pin).
//   key  CARE_ENC_KEY, 32 bytes as 64 hex characters or base64. Production refuses to run without it (fail closed).
//   iv   a fresh random 12 bytes per encryption, stored next to the ciphertext
//   tag  the 16 byte GCM tag, stored separately, so any change to the ciphertext, iv or tag makes decrypt throw
// Plaintext is never logged here or by callers; errors carry no data.

export type Sealed = { cipher: Buffer; iv: Buffer; authTag: Buffer };

const TEST_KEY = crypto.createHash("sha256").update("bsd-care-test-key-not-for-production").digest();

/** Parses a 32 byte key from 64 hex characters or base64. Returns null when it is not exactly 32 bytes. */
export function parseKey(raw: string | undefined): Buffer | null {
  if (!raw) return null;
  const v = raw.trim();
  const buf = /^[0-9a-fA-F]{64}$/.test(v) ? Buffer.from(v, "hex") : Buffer.from(v, "base64");
  return buf.length === 32 ? buf : null;
}

function key(): Buffer {
  const k = parseKey(process.env.CARE_ENC_KEY);
  if (k) return k;
  // A set but malformed key is always an error, so a typo never silently falls back to the shared test key.
  if (process.env.CARE_ENC_KEY || process.env.NODE_ENV === "production") throw new Error("CARE_ENC_KEY must be 32 bytes (64 hex characters or base64)");
  return TEST_KEY; // development and tests only
}

export const careKeyConfigured = () => parseKey(process.env.CARE_ENC_KEY) !== null || process.env.NODE_ENV !== "production";

export function sealBytes(plain: Buffer): Sealed {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const cipher = Buffer.concat([c.update(plain), c.final()]);
  return { cipher, iv, authTag: c.getAuthTag() };
}

export function openBytes(s: Sealed): Buffer {
  const d = crypto.createDecipheriv("aes-256-gcm", key(), s.iv);
  d.setAuthTag(s.authTag);
  return Buffer.concat([d.update(s.cipher), d.final()]); // throws if anything was altered
}

export const sealJson = (value: unknown): Sealed => sealBytes(Buffer.from(JSON.stringify(value), "utf8"));
export const openJson = <T>(s: Sealed): T => JSON.parse(openBytes(s).toString("utf8")) as T;

export type CarePii = { name: string; phone: string; address: string; note?: string };

/** Last three digits only, for the lead's ledger. */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `••• ••• •${digits.slice(-3)}`;
}

export const newStatusToken = () => crypto.randomBytes(24).toString("base64url");
export const hashStatusToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");
export function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
