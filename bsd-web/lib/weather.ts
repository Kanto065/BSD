// Live weather for the hub utility bar from Open-Meteo (free, no key). Fetched on the server and cached for 15 minutes.
// Open-Meteo has no UK warnings, so the amber strip is our own reading of today's forecast and links to the Met Office.

export const WEATHER_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=51.62&longitude=-3.94&current=temperature_2m,weather_code&daily=weather_code,wind_gusts_10m_max&timezone=Europe/London&forecast_days=1";

export type WeatherKind = "sun" | "part" | "cloud" | "fog" | "drizzle" | "rain" | "snow" | "storm";
export type WeatherAlert = "rain" | "snow" | "storm" | "wind";
export type Weather = { temp: number; kind: WeatherKind; alert: WeatherAlert | null };

/** WMO weather code to an icon group. */
export function weatherKind(code: number): WeatherKind {
  if (code === 0) return "sun";
  if (code <= 2) return "part";
  if (code === 3) return "cloud";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  return code >= 95 ? "storm" : "cloud";
}

// Heavy rain, heavy snow and thunder codes, and gusts of 70 km/h (about 43 mph) or more.
const GUST_KMH = 70;
export function weatherAlert(codes: number[], gust: number | null): WeatherAlert | null {
  if (codes.some((c) => c >= 95)) return "storm";
  if (codes.some((c) => c === 75 || c === 86)) return "snow";
  if (codes.some((c) => c === 65 || c === 67 || c === 82)) return "rain";
  if (gust !== null && gust >= GUST_KMH) return "wind";
  return null;
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Reads an Open-Meteo response. Anything unexpected gives null, so the bar falls back to plain text. */
export function parseWeather(raw: unknown): Weather | null {
  const r = raw as { current?: Record<string, unknown>; daily?: Record<string, unknown[]> } | null;
  const temp = num(r?.current?.temperature_2m);
  const code = num(r?.current?.weather_code);
  if (temp === null || code === null) return null;
  const today = num(r?.daily?.weather_code?.[0]);
  return {
    temp: Math.round(temp),
    kind: weatherKind(code),
    alert: weatherAlert(today === null ? [code] : [code, today], num(r?.daily?.wind_gusts_10m_max?.[0])),
  };
}

export async function getWeather(): Promise<Weather | null> {
  try {
    const res = await fetch(WEATHER_URL, { next: { revalidate: 900 }, signal: AbortSignal.timeout(1500) });
    return res.ok ? parseWeather(await res.json()) : null;
  } catch {
    return null;
  }
}
