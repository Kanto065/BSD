"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Moon, Sun, TriangleAlert, Zap } from "lucide-react";
import { THEME_COOKIE, UTILITY, applyDataSaver, readDataSaver, writeDataSaver } from "@/lib/hub";
import { SHELL, tl } from "@/lib/hub-shell-i18n";
import { t, type Lang } from "@/lib/i18n";
import type { Weather, WeatherKind } from "@/lib/weather";
import { useLang, useSetLang } from "@/components/hub/LangProvider";
import SosModal from "@/components/hub/SosModal";

// Top utility bar, 36px tall. Each control keeps a 48px tap area through the ::before overlay.
// Left: live weather (server fetched, falls back to the place name) and the Met Office link. Right: SOS, notifications,
// data saver, dark mode and language. `lite` is the version for bsd.wales, the Pass and the Marketplace: SOS and data saver only.
// Data saver adds the data-saver class to <html> (globals.css hides non-essential images) and is remembered in this browser.

const cell = "relative inline-flex h-9 items-center px-2 before:absolute before:inset-x-0 before:-inset-y-1.5 focus-visible:outline-white";

const ICONS: Record<WeatherKind, typeof Sun> = {
  sun: Sun,
  part: CloudSun,
  cloud: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
};

const LANG_BUTTONS: { lang: Lang; label: string }[] = [
  { lang: "en", label: UTILITY.languages[0] },
  { lang: "bn", label: UTILITY.languages[1] },
];

export default function UtilityBar({ weather = null, dark = false, lite = false }: { weather?: Weather | null; dark?: boolean; lite?: boolean }) {
  const lang = useLang();
  const setLang = useSetLang();
  const s = t(SHELL, lang);
  const [saver, setSaver] = useState(false);
  const [isDark, setDark] = useState(dark);
  const bell = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const on = readDataSaver();
    setSaver(on);
    applyDataSaver(on);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    document.cookie = `${THEME_COOKIE}=${next ? "dark" : "light"}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.classList.toggle("dark", next);
    setDark(next);
  };
  const Icon = weather ? ICONS[weather.kind] : null;

  return (
    <>
      <div className="h-9 bg-top-bar text-xs text-white print:hidden dark:bg-slate-900 sm:text-sm">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-x-1 px-1 sm:px-4">
          <p className="flex min-w-0 items-center gap-1">
            {weather && Icon ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap px-1 font-medium sm:px-2">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{s.place}:</span>
                <span className="sm:hidden">SA1:</span> {weather.temp}°C
              </span>
            ) : (
              <span className="whitespace-nowrap px-1 font-medium sm:px-2">{s.place}</span>
            )}
            <a href={UTILITY.warningsHref} target="_blank" rel="noopener noreferrer" className={`${cell} hidden underline underline-offset-2 sm:inline-flex`}>{s.warnings}</a>
          </p>
          <div className="flex items-center">
            <SosModal triggerClass={cell} />
            {!lite && (
              <button type="button" aria-label={s.notifications} aria-haspopup="dialog" className={cell} onClick={() => bell.current?.showModal()}>
                <Bell className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              role="switch"
              aria-checked={saver}
              aria-label={s.dataSaver}
              className={`${cell} gap-1`}
              onClick={() => {
                writeDataSaver(!saver);
                applyDataSaver(!saver);
                setSaver(!saver);
              }}
            >
              <Zap className={`h-4 w-4 sm:hidden ${saver ? "fill-amber-300 text-amber-300" : ""}`} aria-hidden="true" />
              <span className="hidden sm:inline" aria-hidden="true">
                {s.dataSaver}: <span className="font-bold">{saver ? s.on : s.off}</span>
              </span>
            </button>
            {!lite && (
              <>
                <button type="button" role="switch" aria-checked={isDark} aria-label={s.dark} title={isDark ? s.light : s.dark} className={cell} onClick={toggleTheme}>
                  {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
                </button>
                <div role="group" aria-label={s.language} className="flex items-center">
                  {LANG_BUTTONS.map((b, i) => (
                    <span key={b.lang} className="inline-flex items-center">
                      {i > 0 && <span aria-hidden="true" className="opacity-70">|</span>}
                      <button
                        type="button"
                        lang={b.lang}
                        aria-pressed={lang === b.lang}
                        className={`${cell} ${lang === b.lang ? "font-bold underline underline-offset-2" : "opacity-90"}`}
                        onClick={() => lang !== b.lang && setLang(b.lang)}
                      >
                        {b.label}
                      </button>
                    </span>
                  ))}
                  <span aria-hidden="true" className="hidden opacity-70 sm:inline">|</span>
                  {/* Welsh is not offered until the text exists. */}
                  <button type="button" lang="cy" disabled title={s.comingSoon} aria-label={`${UTILITY.languages[2]} (${s.comingSoon})`} className={`${cell} hidden cursor-not-allowed opacity-60 sm:inline-flex`}>
                    {UTILITY.languages[2]}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
        {!lite && (
          <dialog
            ref={bell}
            aria-labelledby="bell-title"
            onClick={(e) => e.target === bell.current && bell.current?.close()}
            className="sos-dialog m-0 mt-auto w-full max-w-none rounded-t-2xl bg-white p-0 text-slate-900 dark:bg-slate-900 dark:text-slate-100 sm:m-auto sm:max-w-md sm:rounded-2xl"
          >
            <div className="px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
              <div className="flex items-center justify-between">
                <h2 id="bell-title" className="font-heading text-lg font-bold text-navy-shell dark:text-white">{s.notifications}</h2>
                <button type="button" aria-label={s.close} onClick={() => bell.current?.close()} className="flex h-12 w-12 items-center justify-center rounded-full text-2xl hover:bg-slate-100 dark:hover:bg-slate-800">&times;</button>
              </div>
              {/* Stub: no data yet. CLIENT-REVIEW: the empty message is ours. */}
              <ul role="list" className="mt-1">
                {UTILITY.notifications.map((g) => (
                  <li key={g} className="border-b border-slate-200 py-2 dark:border-slate-700">
                    <p className="text-sm font-semibold">{tl(g, lang)}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{s.nothingNew}</p>
                  </li>
                ))}
              </ul>
            </div>
          </dialog>
        )}
      </div>
      {weather?.alert && (
        <p role="status" className="bg-amber-400 px-4 py-1.5 text-center text-sm font-medium text-slate-950 print:hidden">
          <TriangleAlert className="mr-1 inline h-4 w-4 align-[-2px]" aria-hidden="true" />
          {s.alertLead}: {s.alert[weather.alert]}.{" "}
          <a href={UTILITY.warningsHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center font-semibold underline underline-offset-2 focus-visible:outline-slate-950">{s.alertLink}</a>
        </p>
      )}
    </>
  );
}
