"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark } from "lucide-react";
import { apiCall } from "@/lib/member-api";

/** Save on a feed card. Without a signed in member it opens the thread, which has the sign in form. */
export default function SaveThread({ apiBase, refNo, className }: { apiBase: string; refNo: number; className: string }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const toggle = () =>
    apiCall(apiBase, `voice/posts/${refNo}/save`, { method: saved ? "DELETE" : "PUT" })
      .then(() => setSaved(!saved))
      .catch(() => router.push(`/community-voice/q/${refNo}`));
  return <button type="button" aria-pressed={saved} onClick={toggle} className={className}><Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} aria-hidden="true" />{saved ? "Saved" : "Save"}</button>;
}
