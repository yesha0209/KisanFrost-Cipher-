/**
 * Forecast loading with a DynamoDB cache, so many farmers in one district cost
 * a single Open-Meteo call per 30 minutes.
 */
import { districtKey, type District } from "../shared/catalog";
import { fetchForecasts, syntheticForecast, type Forecast } from "../shared/weather";
import { getStore } from "./store";
import { log } from "./common";

export const CACHE_MINUTES = 30;
const DAY = 86400;

/** `WEATHER_MODE=synthetic` is for local development ONLY. It never runs in AWS unless you set it. */
function isSynthetic() { return process.env.WEATHER_MODE === "synthetic"; }
function syntheticFor(d: District, now: Date, pastDays = 0): Forecast {
  // Vary the demo low by latitude so the local map shows a spread of risks.
  const low = Math.round((14 - (d.lat - 8) * 0.5) * 10) / 10; // colder further north
  return syntheticForecast(d, now, Math.max(-3, Math.min(14, low)), { pastDays });
}

export async function loadForecast(d: District, now = new Date()): Promise<{ forecast: Forecast; cache: "hit" | "miss" | "stale" }> {
  const store = getStore();
  const pk = `SNAP#${districtKey(d)}`;
  const snap = await store.get(pk, "LATEST");
  const ageMin = snap ? (now.getTime() - Date.parse(snap.fetchedAt)) / 60000 : Infinity;
  if (snap && ageMin < CACHE_MINUTES) return { forecast: snap.forecast as Forecast, cache: "hit" };

  try {
    const [forecast] = isSynthetic() ? [syntheticFor(d, now)] : await fetchForecasts([d]);
    await saveSnapshot(d, forecast!, now);
    return { forecast: forecast!, cache: "miss" };
  } catch (e) {
    log("error", "forecast fetch failed", { district: districtKey(d), err: (e as Error).message });
    if (snap) return { forecast: snap.forecast as Forecast, cache: "stale" }; // engine marks it stale
    throw e;
  }
}

export async function saveSnapshot(d: District, forecast: Forecast, now = new Date()) {
  await getStore().put({
    PK: `SNAP#${districtKey(d)}`, SK: "LATEST", entityType: "SNAPSHOT",
    fetchedAt: forecast.fetchedAt, forecast, ttl: Math.floor(now.getTime() / 1000) + 3 * DAY,
  });
}

/** Batched fetch used by the pipeline (25 districts per Open-Meteo call). */
export async function fetchMany(ds: District[], now = new Date(), opts: { pastDays?: number } = {}): Promise<Map<string, Forecast>> {
  const out = new Map<string, Forecast>();
  if (isSynthetic()) { ds.forEach((d) => out.set(districtKey(d), syntheticFor(d, now, opts.pastDays ?? 0))); return out; }
  for (let i = 0; i < ds.length; i += 25) {
    const chunk = ds.slice(i, i + 25);
    try {
      const fs = await fetchForecasts(chunk, opts);
      chunk.forEach((d, j) => out.set(districtKey(d), fs[j]!));
    } catch (e) {
      log("error", "batch forecast failed", { size: chunk.length, err: (e as Error).message });
    }
  }
  return out;
}
