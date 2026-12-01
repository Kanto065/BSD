"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/hub/LangProvider";
import { useMember } from "@/components/portal/useMember";
import { HOME, fill } from "@/lib/hub-home";
import { t } from "@/lib/i18n";

// Section 1 visual: a CSS scroll-snap slider of drawn Swansea Bay scenes (no photos, no slider library) and the
// personal greeting. It moves on its own every 7 seconds unless the visitor prefers reduced motion, hovers or focuses it.

const SKY = ["from-sky-700 via-sky-500 to-amber-200", "from-indigo-900 via-sky-800 to-teal-500", "from-teal-800 via-emerald-600 to-lime-200"];

function Scene({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-full w-full" aria-hidden="true">
      {n === 0 && (
        <>
          <circle cx="320" cy="40" r="18" fill="#fde68a" />
          <path d="M0 80 Q100 60 200 78 T400 74 V120 H0Z" fill="#0f766e" opacity=".55" />
          <path d="M0 92 Q120 84 220 94 T400 90 V120 H0Z" fill="#0c4a6e" />
          <path d="M60 96 l22 0 -4 6 -14 0Z M64 96 v-14 l10 12Z" fill="#f8fafc" />
        </>
      )}
      {n === 1 && (
        <>
          <path d="M250 70 l8 -40 h8 l8 40Z" fill="#f8fafc" />
          <rect x="252" y="40" width="20" height="5" fill="#dc2626" />
          <path d="M262 30 l-60 -18 v8Z" fill="#fde68a" opacity=".5" />
          <path d="M200 74 Q260 60 330 74 V120 H200Z" fill="#334155" />
          <path d="M0 88 Q100 80 200 90 T400 86 V120 H0Z" fill="#0c4a6e" />
        </>
      )}
      {n === 2 && (
        <>
          <path d="M0 70 Q80 30 160 62 T320 50 T400 58 V120 H0Z" fill="#166534" opacity=".7" />
          <path d="M0 86 Q90 70 190 88 T400 82 V120 H0Z" fill="#fcd34d" opacity=".8" />
          <path d="M0 100 Q120 92 240 102 T400 98 V120 H0Z" fill="#0369a1" />
        </>
      )}
    </svg>
  );
}

export default function HeroSlider({ apiBase }: { apiBase: string }) {
  const lang = useLang();
  const { member, checking } = useMember(apiBase);
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = HOME.slides.length;

  const go = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: el.clientWidth * i, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => go((at + 1) % count), 7000);
    return () => clearInterval(id);
  }, [at, paused, count]);

  return (
    <div className="relative" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div
        ref={track}
        role="group"
        aria-roledescription="carousel"
        aria-label={t(HOME.slidesLabel, lang)}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {HOME.slides.map((s, i) => (
          <div key={s.en} role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${count}`} className={`relative h-36 w-full shrink-0 snap-center bg-gradient-to-b sm:h-44 ${SKY[i]}`}>
            <Scene n={i} />
            <p className="absolute left-4 top-3 rounded-full bg-slate-900/50 px-3 py-1 text-xs font-semibold text-white">{t(s, lang)}</p>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-center gap-1">
        {HOME.slides.map((s, i) => (
          <button key={s.en} type="button" onClick={() => go(i)} aria-label={fill(t(HOME.slideGo, lang), { n: i + 1 })} aria-current={at === i} className="flex h-12 w-12 items-center justify-center">
            <span className={`block h-2.5 rounded-full ${at === i ? "w-6 bg-white" : "w-2.5 bg-white/50"}`} />
          </button>
        ))}
      </div>
      <p className="mt-2 min-h-7 text-lg font-semibold text-teal-200" aria-live="polite">
        {checking ? "" : member ? fill(t(HOME.welcomeBack, lang), { name: member.name.split(" ")[0] ?? member.name }) : t(HOME.welcome, lang)}
      </p>
    </div>
  );
}
