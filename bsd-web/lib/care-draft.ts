// Offline draft for the confidential request form. When the phone has no signal the form is kept in IndexedDB on the
// device and sent when the browser fires "online" (or the page is opened again). No Background Sync dependency.
// The draft holds what the person typed, so it is deleted the moment the server accepts it.

const DB = "bc-care";
const STORE = "draft";
const KEY = "request";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = f(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

/** True if saved. False when IndexedDB is unavailable (private window), so the caller can say so honestly. */
export async function saveDraft(body: unknown): Promise<boolean> {
  try {
    await run("readwrite", (s) => s.put(body, KEY));
    return true;
  } catch {
    return false;
  }
}
export async function loadDraft<T>(): Promise<T | null> {
  try {
    return ((await run("readonly", (s) => s.get(KEY))) as T | undefined) ?? null;
  } catch {
    return null;
  }
}
export async function clearDraft(): Promise<void> {
  try {
    await run("readwrite", (s) => s.delete(KEY));
  } catch {
    // nothing to clear
  }
}

/** A network failure (fetch threw) or a server that is down may be retried later. A 4xx answer will not change by retrying. */
export const isRetryable = (status: number | null) => status === null || status === 429 || status >= 500;
