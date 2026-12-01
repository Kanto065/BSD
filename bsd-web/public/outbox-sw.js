// Background Sync for queued submits (client doc 7.3). Mirrors lib/outbox.ts: keep the two in step.
// Registered alone on marketplace.bsd.wales (market post) and imported by hub-sw.js on bayconnect.uk (care request).
// The page puts an entry in IndexedDB "bc-outbox" and registers the "bc-outbox" sync. When the device is online the
// browser fires "sync", this sends each entry, keeps the server's answer in "done" for the page, deletes the entry
// and tells open pages. A failed send throws, so the browser tries the sync again later.
/* eslint-disable no-restricted-globals */

function outboxOpen() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("bc-outbox", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("queue");
      r.result.createObjectStore("done");
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function outboxTx(db, stores, mode, f) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(stores, mode);
    const req = f(t);
    t.oncomplete = () => resolve(req ? req.result : undefined);
    t.onerror = () => reject(t.error);
  });
}

const outboxRetryable = (status) => status === null || status === 429 || status >= 500;

async function outboxReplay(e) {
  const init = { method: "POST", credentials: "include" };
  if (e.body.json !== undefined) {
    init.body = e.body.json;
    init.headers = { "content-type": "application/json" };
  } else {
    const f = new FormData();
    for (const [k, v] of e.body.form) f.append(k, v);
    init.body = f;
  }
  let res;
  try {
    res = await fetch(e.url, init);
  } catch {
    return null;
  }
  if (outboxRetryable(res.status)) return null;
  const data = await res.json().catch(() => ({}));
  return res.ok ? { ok: true, status: res.status, data } : { ok: false, status: res.status, data, draft: e.draft };
}

async function outboxFlush() {
  const db = await outboxOpen();
  let left = 0;
  try {
    const all = (await outboxTx(db, ["queue"], "readonly", (t) => t.objectStore("queue").getAll())) || [];
    for (const e of all) {
      const out = await outboxReplay(e);
      if (!out) {
        left++;
        continue;
      }
      await outboxTx(db, ["queue", "done"], "readwrite", (t) => {
        t.objectStore("done").put(out, e.kind);
        t.objectStore("queue").delete(e.kind);
      });
    }
  } finally {
    db.close();
  }
  const pages = await self.clients.matchAll({ includeUncontrolled: true });
  pages.forEach((c) => c.postMessage({ type: "bc-outbox" }));
  if (left) throw new Error("outbox: retry later");
}

self.addEventListener("sync", (e) => {
  if (e.tag === "bc-outbox") e.waitUntil(outboxFlush());
});

// Standalone (marketplace): take over at once. hub-sw.js has its own install and activate.
if (!self.HUB_SW) {
  self.addEventListener("install", () => self.skipWaiting());
  self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
}
