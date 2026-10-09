"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { UTILITY, readDataSaver, writeDataSaver } from "@/lib/hub";

// Top utility bar. Static for now: no live weather or alerts. Data saver is remembered in this browser only.

const cell = "inline-flex min-h-12 items-center px-2 focus-visible:outline-white";

export default function UtilityBar() {
  const [saver, setSaver] = useState(false);
  useEffect(() => setSaver(readDataSaver()), []);

  return (
    <div className="bg-top-bar text-xs text-white print:hidden sm:text-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-2 px-2 sm:px-4">
        <p className="inline-flex min-h-12 items-center px-2 font-medium">{UTILITY.place}</p>
        <p role="status" className="hidden min-h-12 flex-1 items-center justify-center px-2 text-center sm:inline-flex">{UTILITY.alert}</p>
        <div className="flex items-center">
          <Link href={UTILITY.sosHref} className={`${cell} font-bold underline underline-offset-2`}>{UTILITY.sos}</Link>
          <button
            type="button"
            role="switch"
            aria-checked={saver}
            className={`${cell} gap-1`}
            onClick={() => {
              writeDataSaver(!saver);
              setSaver(!saver);
            }}
          >
            Data Saver: <span className="font-bold">{saver ? "ON" : "OFF"}</span>
          </button>
          <span className={cell}>{UTILITY.language}</span>
        </div>
      </div>
    </div>
  );
}
