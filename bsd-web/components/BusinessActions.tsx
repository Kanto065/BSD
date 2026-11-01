"use client";

import { useEffect, useState } from "react";
import { Bookmark, Copy, Share2 } from "lucide-react";
import { SAVED_KEY, parseSaved, toggleSavedSlug } from "@/lib/directory-actions";

// Save, Share and click-to-copy postcode on a business page (Master Document v1.1, Directory 4.D and 7). Saving is kept
// in this browser only (no account, nothing sent). Every message appears in a status line that screen readers announce.
// A short vibration plays on phones that support it.

const btn =
  "press touch-manipulation select-none inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-brand-navy hover:border-brand-blue";

const buzz = () => {
  try {
    navigator.vibrate?.(15);
  } catch {
    // Not every phone allows it.
  }
};

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function useToast() {
  const [text, setText] = useState("");
  useEffect(() => {
    if (!text) return;
    const t = setTimeout(() => setText(""), 2500);
    return () => clearTimeout(t);
  }, [text]);
  return [text, setText] as const;
}

const Toast = ({ text }: { text: string }) => (
  <p role="status" aria-live="polite" className="min-h-5 text-sm font-semibold text-brand-teal-dark">
    {text}
  </p>
);

export function SaveShare({ slug, name }: { slug: string; name: string }) {
  const [saved, setSaved] = useState(false);
  const [toast, setToast] = useToast();

  useEffect(() => {
    try {
      setSaved(parseSaved(localStorage.getItem(SAVED_KEY)).includes(slug));
    } catch {
      // Storage can be blocked, the button then works for this visit only.
    }
  }, [slug]);

  function save() {
    buzz();
    let current: string[] = [];
    try {
      current = parseSaved(localStorage.getItem(SAVED_KEY));
    } catch {
      // see above
    }
    const next = toggleSavedSlug(current, slug);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next.list));
    } catch {
      // see above
    }
    setSaved(next.saved);
    setToast(next.saved ? "Saved on this device." : "Removed from saved.");
  }

  async function share() {
    buzz();
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: name, text: `${name} on BSD Wales`, url });
      else setToast((await copyText(url)) ? "Link copied." : "Copy the link from the address bar.");
    } catch {
      // The person closed the share sheet, nothing to report.
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={save} aria-pressed={saved} className={btn}>
          <Bookmark className="h-4 w-4" fill={saved ? "currentColor" : "none"} aria-hidden="true" />
          {saved ? "Saved" : "Save"}
        </button>
        <button type="button" onClick={() => void share()} className={btn}>
          <Share2 className="h-4 w-4" aria-hidden="true" />
          Share
        </button>
      </div>
      <Toast text={toast} />
    </div>
  );
}

export function CopyPostcode({ postcode }: { postcode: string }) {
  const [toast, setToast] = useToast();
  return (
    <div className="mt-1">
      <button
        type="button"
        aria-label={`Copy postcode ${postcode}`}
        onClick={async () => {
          buzz();
          setToast((await copyText(postcode)) ? "Copied!" : "Select the postcode to copy it.");
        }}
        className="press touch-manipulation inline-flex min-h-12 items-center gap-2 rounded-md px-1 text-sm font-semibold text-slate-800 hover:text-brand-blue"
      >
        {postcode}
        <Copy className="h-4 w-4" aria-hidden="true" />
      </button>
      <Toast text={toast} />
    </div>
  );
}
