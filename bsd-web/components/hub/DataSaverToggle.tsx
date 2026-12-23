"use client";

import { useEffect, useState } from "react";
import { Zap } from "lucide-react";
import { DATA_SAVER_EVENT, readDataSaver, setDataSaver } from "@/lib/hub";

/** The same setting as the switch in the top bar. */
export default function DataSaverToggle() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(readDataSaver());
    const sync = (e: Event) => setOn((e as CustomEvent<boolean>).detail);
    window.addEventListener(DATA_SAVER_EVENT, sync);
    return () => window.removeEventListener(DATA_SAVER_EVENT, sync);
  }, []);
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => setDataSaver(!on)} className="press inline-flex min-h-12 items-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-navy-shell">
      <Zap className={`size-4 ${on ? "fill-current" : ""}`} aria-hidden="true" />Data Saver: {on ? "ON" : "OFF"}
    </button>
  );
}
