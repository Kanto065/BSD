// Offline outbox for submits (client doc 7.3, Background Sync). A form that cannot reach the server is kept in
// IndexedDB ("bc-outbox"), one entry per form kind. Where Background Sync exists, the service worker
// (public/outbox-sw.js) sends it as soon as the device is online, even with the page closed, and keeps the answer in
// the "done" store for the page to show. Elsewhere (Safari, Firefox) the page sends it on the "online" event or the next
// visit. public/outbox-sw.js repeats replay() in plain JS: keep the two in step.
// The entry holds what the person typed, so it is deleted the moment the server answers.

export type OutboxKind = "care" | "market";
export type OutboxBody = { json: string } | { form: [string, FormDataEntryValue][] };
export type OutboxEntry = { kind: OutboxKind; url: string; body: OutboxBody; draft?: unknown; at: number };
export type OutboxResult = { ok: boolean; status: number; data: Record<string, unknown>; draft?: unknown };

export const OUTBOX_DB = "bc-outbox";
export const OUTBOX_TAG = "bc-outbox";

/** A network failure (null) or a server that is down may be retried later. A 4xx answer will not change by retrying. */
export const isRetryable = (status: number | null) => status === null || status === 429 || status >= 500;

export const formToBody = (f: FormData): OutboxBody => ({ form: [...f.entries()] });
export function bodyToInit(b: OutboxBody): RequestInit {
  if ("json" in b) return { body: b.json, headers: { "content-type": "application/json" } };
  const f = new FormData();
  for (const [k, v] of b.form) f.append(k, v);
  return { body: f };
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(OUTBOX_DB, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("queue");
      r.result.createObjectStore("done");
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function tx<T>(stores: string[], mode: IDBTransactionMode, f: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open();
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const t = db.transaction(stores, mode);
      const req = f(t);
      t.oncomplete = () => resolve(req ? req.result : undefined);
      t.onerror = () => reject(t.error);
    });
  } finally {
    db.close();
  }
}

/** Sends one entry. null means try again later (no signal, or the server is down). */
export async function replay(e: Omit<OutboxEntry, "at">): Promise<OutboxResult | null> {
  let res: Response;
  try {
    res = await fetch(e.url, { method: "POST", credentials: "include", ...bodyToInit(e.body) });
  } catch {
    return null;
  }
  if (isRetryable(res.status)) return null;
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, data, ...(res.ok ? {} : { draft: e.draft }) };
}

async function requestSync(): Promise<boolean> {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const sync = (reg as (ServiceWorkerRegistration & { sync?: { register: (tag: string) => Promise<void> } }) | undefined)?.sync;
    if (!reg?.active || !sync) return false;
    await sync.register(OUTBOX_TAG);
    return true;
  } catch {
    return false;
  }
}

/** Keeps the submit for later. False when IndexedDB is unavailable (private window), so the caller can say so. */
export async function enqueue(e: Omit<OutboxEntry, "at">): Promise<boolean> {
  try {
    await tx(["queue"], "readwrite", (t) => t.objectStore("queue").put({ ...e, at: Date.now() }, e.kind));
  } catch {
    return false;
  }
  void kick();
  return true;
}

export async function pending(kind: OutboxKind): Promise<OutboxEntry | null> {
  try {
    return ((await tx(["queue"], "readonly", (t) => t.objectStore("queue").get(kind))) as OutboxEntry | undefined) ?? null;
  } catch {
    return null;
  }
}

/** The server's answer to a queued submit, once. It is removed as it is read. */
export async function takeDone(kind: OutboxKind): Promise<OutboxResult | null> {
  try {
    const r = (await tx(["done"], "readonly", (t) => t.objectStore("done").get(kind))) as OutboxResult | undefined;
    if (r) await tx(["done"], "readwrite", (t) => t.objectStore("done").delete(kind));
    return r ?? null;
  } catch {
    return null;
  }
}

let flushing = false;
/** Sends what is queued from the page itself (browsers without Background Sync). */
export async function flushFromPage(): Promise<void> {
  if (flushing) return;
  flushing = true;
  try {
    const all = ((await tx(["queue"], "readonly", (t) => t.objectStore("queue").getAll())) ?? []) as OutboxEntry[];
    for (const e of all) {
      const out = await replay(e);
      if (!out) continue;
      await tx(["queue", "done"], "readwrite", (t) => {
        t.objectStore("done").put(out, e.kind);
        t.objectStore("queue").delete(e.kind);
      });
    }
  } catch {
    // storage gone: nothing to send
  } finally {
    flushing = false;
  }
}

/** Background Sync when the browser has it, otherwise send now if online. */
async function kick(): Promise<void> {
  if (await requestSync()) return;
  if (navigator.onLine) await flushFromPage();
}

/** Calls onChange after the worker or the page sent something. Returns the clean up. */
export function watchOutbox(onChange: () => void): () => void {
  const online = () => void kick().then(onChange);
  const msg = (ev: MessageEvent) => ev.data?.type === OUTBOX_TAG && onChange();
  window.addEventListener("online", online);
  navigator.serviceWorker?.addEventListener("message", msg);
  return () => {
    window.removeEventListener("online", online);
    navigator.serviceWorker?.removeEventListener("message", msg);
  };
}

/** Called once when a form with a queue opens: send anything left from an earlier visit. */
export const resumeOutbox = () => kick();
