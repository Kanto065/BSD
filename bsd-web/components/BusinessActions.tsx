"use client";

import { useEffect, useState } from "react";
import { Bookmark, Copy, Heart, Share2 } from "lucide-react";
import { SAVED_KEY, parseSaved, toggleSavedSlug } from "@/lib/directory-actions";
import { deleteSaved, directoryRows, getSaved, putSaved, syncSaved } from "@/lib/my-bayconnect";

// Save, Share and click-to-copy postcode on a business page (Master Document v1.1, Directory 4.D and 7). Signed in,
// saves go to the account (My BayConnect, Saved Items); signed out they stay in this browser and move to the account at
// the next signed-in visit. Every message appears in a status line that screen readers announce.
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

export function SaveShare({ slug, name, apiBase }: { slug: string; name: string; apiBase: string }) {
  const [saved, setSaved] = useState(false);
  const [account, setAccount] = useState(false); // true when signed in: saves live on the account (My BayConnect)
  const [toast, setToast] = useToast();

  useEffect(() => {
    let local: string[] = [];
    try {
      local = parseSaved(localStorage.getItem(SAVED_KEY));
      setSaved(local.includes(slug));
    } catch {
      // Storage can be blocked, the button then works for this visit only.
    }
    // Signed in: move this device's saves to the account once, then read the account. Signed out keeps the device list.
    (async () => {
      if (local.length) {
        await syncSaved(apiBase, directoryRows(local, { [slug]: name }));
        try {
          localStorage.removeItem(SAVED_KEY);
        } catch {
          // see above
        }
      }
      const r = await getSaved(apiBase);
      setSaved(r.items.some((i) => i.module === "directory" && i.refId === slug));
      setAccount(true);
    })().catch(() => setAccount(false));
  }, [slug, name, apiBase]);

  async function save() {
    buzz();
    if (account) {
      try {
        if (saved) await deleteSaved(apiBase, "directory", slug);
        else await putSaved(apiBase, directoryRows([slug], { [slug]: name })[0]!);
        setSaved(!saved);
        setToast(saved ? "Removed from saved." : "Saved to My BayConnect.");
      } catch {
        setToast("Could not save. Please try again.");
      }
      return;
    }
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
        <button type="button" onClick={() => void save()} aria-pressed={saved} className={btn}>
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

/**
 * The heart on a listing card. ponytail: it shows this device's saves only and never asks the account first (a grid
 * would send one request per card), so a listing saved on another phone starts as not saved here. The profile page knows.
 */
export function SaveIcon({ slug, name, apiBase, className }: { slug: string; name: string; apiBase: string; className: string }) {
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    try {
      setSaved(parseSaved(localStorage.getItem(SAVED_KEY)).includes(slug));
    } catch {
      // Storage can be blocked.
    }
  }, [slug]);
  async function toggle() {
    buzz();
    const next = !saved;
    setSaved(next);
    try {
      if (next) await putSaved(apiBase, directoryRows([slug], { [slug]: name })[0]!);
      else await deleteSaved(apiBase, "directory", slug);
    } catch {
      // Signed out: keep it on this device, the profile page moves it to the account at the next signed in visit.
      try {
        const list = parseSaved(localStorage.getItem(SAVED_KEY));
        if (list.includes(slug) !== next) localStorage.setItem(SAVED_KEY, JSON.stringify(toggleSavedSlug(list, slug).list));
      } catch {
        // see above
      }
    }
  }
  return (
    <button type="button" aria-pressed={saved} aria-label={`Save ${name}`} onClick={() => void toggle()} className={className}>
      <Heart className="h-5 w-5" fill={saved ? "currentColor" : "none"} aria-hidden="true" />
    </button>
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
