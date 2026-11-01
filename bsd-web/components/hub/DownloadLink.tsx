"use client";

import { A } from "@/components/hub/ui";
import { countDownload } from "@/lib/travel";

/** A link that counts one open or download of a Resources item (a real counter), then lets the browser follow it. */
export default function DownloadLink({ apiBase, slug, href, className, children }: { apiBase: string; slug: string; href: string; className?: string; children: React.ReactNode }) {
  return (
    <span onClick={() => void countDownload(apiBase, slug).catch(() => {})}>
      <A href={href} className={className}>{children}</A>
    </span>
  );
}

/** Counts the download, then opens the print dialog where the page can be saved as a PDF. */
export function PrintButton({ apiBase, slug, className, children }: { apiBase: string; slug: string; className?: string; children: React.ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => { void countDownload(apiBase, slug).catch(() => {}); window.print(); }}>
      {children}
    </button>
  );
}
