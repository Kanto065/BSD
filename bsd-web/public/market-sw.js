// Marketplace worker: queued posts (outbox) and the last pages seen, so listings still open without a signal.
// Both files are shared with the other sites. sw.js never touches API answers, and the pages it keeps hold no member data.
importScripts("/outbox-sw.js", "/sw.js");
