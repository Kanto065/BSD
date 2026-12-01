// Hub language: English plus Bangla. The choice lives in the bc_lang cookie so server pages render in it.
// Each feature keeps its own strings as { en, bn } dictionaries and picks with t(). Welsh is not offered until text exists.
export const LANGS = ["en", "bn"] as const;
export type Lang = (typeof LANGS)[number];
export type Dict<T> = Record<Lang, T>;
export const LANG_COOKIE = "bc_lang";

export function asLang(v: string | undefined | null): Lang {
  return v === "bn" ? "bn" : "en";
}

export function t<T>(d: Dict<T>, lang: Lang): T {
  return d[lang] ?? d.en;
}
