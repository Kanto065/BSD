import { apiBase } from "@/lib/api";
import { DEFAULT_CONFIG, PAGE_PATHS, hiddenPaths, isVisible, moduleKeysFor, normalizeConfig, type SiteConfig } from "@/lib/sections";
import type { SiteKey } from "@/lib/site";

// Used by middleware. A prerendered page keeps answering 200 from the ISR cache even when its own code calls
// notFound(), so hidden pages are stopped here before the cache is reached. The settings are kept in memory
// for 30 seconds, so a page hidden in the admin panel answers 404 within about a minute.
// On bsd.wales single pages can be hidden; on the hub and market hosts whole modules can be switched off.
const TTL_MS = 30_000;
let cached: { at: number; config: SiteConfig } = { at: 0, config: DEFAULT_CONFIG };

async function current(now = Date.now()): Promise<SiteConfig> {
  if (now - cached.at < TTL_MS) return cached.config;
  // Set before the fetch so a slow or failing API is not retried by every request. On failure the last good copy stays.
  cached = { at: now, config: cached.config };
  try {
    const res = await fetch(`${apiBase()}/site/config`, { cache: "no-store", signal: AbortSignal.timeout(2000) });
    if (res.ok) cached = { at: now, config: normalizeConfig(await res.json()) };
  } catch {
    // keep the previous copy
  }
  return cached.config;
}

const HIDEABLE = new Set(Object.values(PAGE_PATHS));

/** True when this request is for a hideable page or module that the admin has hidden. */
export async function isHiddenRequest(pathname: string, site: SiteKey = "bsd"): Promise<boolean> {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (site === "bsd") return HIDEABLE.has(path) && hiddenPaths(await current()).includes(path);
  const keys = moduleKeysFor(site, path);
  if (!keys.length) return false;
  const config = await current();
  return keys.some((k) => !isVisible(config, k));
}
