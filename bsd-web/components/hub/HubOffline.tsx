"use client";

import { useEffect } from "react";
import { siteFromHost } from "@/lib/site";

// Registers the hub worker (public/hub-sw.js) on bayconnect.uk only: offline SOS, guides and timetables, the /offline
// page and Background Sync for queued submits. Renders nothing.
export default function HubOffline() {
  useEffect(() => {
    if ("serviceWorker" in navigator && siteFromHost(location.host) === "hub") navigator.serviceWorker.register("/hub-sw.js").catch(() => undefined);
  }, []);
  return null;
}
