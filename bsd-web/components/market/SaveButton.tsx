"use client";

import { useState } from "react";
import { Bookmark } from "lucide-react";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";

/**
 * Save on a card. It saves straight away for a signed in member and sends anyone else to the sign in page. A card does
 * not ask the server whether it was saved before: saving twice is harmless, and a page of cards stays one request.
 */
export default function SaveButton({ apiBase, path, title, signInHref }: { apiBase: string; path: string; title: string; signInHref: string }) {
  const [saved, setSaved] = useState(false);
  const [note, setNote] = useState("");
  return (
    <>
      <button
        type="button"
        aria-pressed={saved}
        aria-label={`${saved ? "Saved" : "Save"} ${title}`}
        className="press flex h-12 w-12 touch-manipulation items-center justify-center rounded-full bg-white/95 text-bc-shell shadow-sm ring-1 ring-slate-200 hover:text-bc-bar"
        onClick={async () => {
          const next = !saved;
          setSaved(next);
          setNote("");
          try {
            await apiCall(apiBase, path, { method: next ? "PUT" : "DELETE" });
            setNote(next ? "Saved" : "Removed");
          } catch (e) {
            setSaved(!next);
            if (e instanceof ApiError && (e.status === 401 || e.status === 403)) window.location.assign(signInHref);
            else setNote("Could not save. Please try again.");
          }
        }}
      >
        <Bookmark className="h-5 w-5" fill={saved ? "currentColor" : "none"} aria-hidden="true" />
      </button>
      <span role="status" className="sr-only">{note}</span>
    </>
  );
}
