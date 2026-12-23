"use client";

import { timeAgo } from "@/lib/voice-api";

/** "15 mins ago". The age moves between the server render and the browser, so the text is allowed to differ on hydration. */
export default function TimeAgo({ iso }: { iso: string }) {
  return <time dateTime={iso} suppressHydrationWarning>{timeAgo(iso)}</time>;
}
