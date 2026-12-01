import { describe, expect, it } from "vitest";
import { parseWeather, weatherAlert, weatherKind } from "./weather";

describe("weather", () => {
  it("reads current temperature and icon, with no alert on a calm day", () => {
    const raw = { current: { temperature_2m: 17.6, weather_code: 2 }, daily: { weather_code: [3], wind_gusts_10m_max: [30] } };
    expect(parseWeather(raw)).toEqual({ temp: 18, kind: "part", alert: null });
  });

  it("raises the amber strip for heavy rain, snow, thunder and strong gusts", () => {
    expect(weatherAlert([3, 65], 20)).toBe("rain");
    expect(weatherAlert([75], null)).toBe("snow");
    expect(weatherAlert([95, 65], 90)).toBe("storm");
    expect(weatherAlert([1], 72)).toBe("wind");
    expect(weatherAlert([61, 80], 50)).toBeNull();
  });

  it("maps WMO codes to icon groups", () => {
    expect([0, 1, 3, 45, 53, 63, 81, 73, 96].map(weatherKind)).toEqual(["sun", "part", "cloud", "fog", "drizzle", "rain", "rain", "snow", "storm"]);
  });

  it("gives null for anything unexpected", () => {
    expect(parseWeather(null)).toBeNull();
    expect(parseWeather({ current: { temperature_2m: "18" } })).toBeNull();
    expect(parseWeather({ error: true, reason: "x" })).toBeNull();
  });
});
