"use client";

import { useState } from "react";
import { Play } from "lucide-react";

/** The player loads on a tap, so no video site is contacted before that. */
export default function VideoWalkthrough({ src, title }: { src: string; title: string }) {
  const [on, setOn] = useState(false);
  if (on) return <iframe src={src} title={`Video walkthrough: ${title}`} allow="fullscreen; picture-in-picture" allowFullScreen className="aspect-video w-full rounded-xl border-0 bg-slate-900" />;
  return (
    <button type="button" onClick={() => setOn(true)} className="press inline-flex min-h-12 items-center gap-2 rounded-full border border-slate-300 bg-white px-5 font-semibold text-navy-shell hover:border-top-bar">
      <Play className="h-5 w-5" aria-hidden="true" />Watch Video Walkthrough
    </button>
  );
}
