/**
 * Open-Meteo forecast client + a synthetic forecast for demos and tests.
 * Works in the browser and in Lambda (uses global fetch only).
 * India has a single time zone (IST, +05:30), so every timestamp is IST.
 */
export interface HourPoint {
  /** ISO local time with offset, e.g. 2026-12-19T05:00+05:30 */
  t: string;
  /** Same instant, epoch milliseconds. */
  ms: number;
  /** Air temperature at 2 m, in degrees C. */
  temp: number;
  /** Relative humidity, percent. */
  rh: number;
  /** Wind speed at 10 m, km/h. */
  wind: number;
}
export interface Forecast {
  lat: number;
  lon: number;
  /** When we fetched it (ISO). */
  fetchedAt: string;
  hours: HourPoint[];
}
export interface Point { lat: number; lon: number }

export const IST_OFFSET_MS = 5.5 * 3600_000;
const HOUR = 3600_000;

export function openMeteoUrl(points: Point[], opts: { pastDays?: number; forecastDays?: number } = {}): string {
  const q = new URLSearchParams({
    latitude: points.map((p) => p.lat.toFixed(3)).join(","),
    longitude: points.map((p) => p.lon.toFixed(3)).join(","),
    hourly: "temperature_2m,relative_humidity_2m,wind_speed_10m",
    timezone: "Asia/Kolkata",
    forecast_days: String(opts.forecastDays ?? 3),
  });
  if (opts.pastDays) q.set("past_days", String(opts.pastDays));
  return `https://api.open-meteo.com/v1/forecast?${q.toString()}`;
}

interface OMHourly {
  time: string[];
  temperature_2m: (number | null)[];
  relative_humidity_2m: (number | null)[];
  wind_speed_10m: (number | null)[];
}
interface OMResponse { latitude: number; longitude: number; hourly: OMHourly }

/** Parse one or many locations. Open-Meteo returns an array when several points are requested. */
export function parseOpenMeteo(json: unknown, fetchedAt: string): Forecast[] {
  const list = (Array.isArray(json) ? json : [json]) as OMResponse[];
  return list.map((r) => {
    const h = r?.hourly;
    if (!h?.time?.length) throw new Error("WEATHER_BAD_RESPONSE");
    const hours: HourPoint[] = [];
    for (let i = 0; i < h.time.length; i++) {
      const temp = h.temperature_2m[i];
      if (temp == null) continue; // skip gaps rather than invent values
      const local = h.time[i]!; // "2026-12-19T05:00" in IST
      hours.push({
        t: `${local}+05:30`,
        ms: Date.parse(`${local}:00+05:30`),
        temp,
        rh: h.relative_humidity_2m[i] ?? 0,
        wind: h.wind_speed_10m[i] ?? 0,
      });
    }
    return { lat: r.latitude, lon: r.longitude, fetchedAt, hours };
  });
}

export async function fetchForecasts(
  points: Point[],
  opts: { pastDays?: number; forecastDays?: number; signal?: AbortSignal } = {},
): Promise<Forecast[]> {
  const url = openMeteoUrl(points, opts);
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { signal: opts.signal ?? AbortSignal.timeout(12_000) });
      if (res.status === 429 || res.status >= 500) throw new Error(`WEATHER_HTTP_${res.status}`);
      if (!res.ok) throw new Error(`WEATHER_HTTP_${res.status}`);
      return parseOpenMeteo(await res.json(), new Date().toISOString());
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("WEATHER_UNAVAILABLE");
}

export function istDateString(d: Date): string {
  return new Date(d.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}
export function istHour(d: Date): number {
  return new Date(d.getTime() + IST_OFFSET_MS).getUTCHours();
}
export function formatIst(ms: number): string {
  return new Date(ms + IST_OFFSET_MS).toISOString().slice(0, 16) + "+05:30";
}

/**
 * Synthetic forecast with a chosen overnight low. Used ONLY for clearly-labelled
 * demo nights, local development and tests. Never present it as a real forecast.
 */
export function syntheticForecast(
  p: Point, now: Date, lowC: number, opts: { amplitude?: number; rh?: number; wind?: number; pastDays?: number; days?: number } = {},
): Forecast {
  const amp = opts.amplitude ?? 7;
  const mean = lowC + amp;
  const istMs = now.getTime() + IST_OFFSET_MS;
  const past = opts.pastDays ?? 0;
  const dayStart = Math.floor(istMs / 86400_000) * 86400_000 - IST_OFFSET_MS - past * 86400_000;
  const hours: HourPoint[] = [];
  for (let i = 0; i < (opts.days ?? 3) * 24 + past * 24; i++) {
    const ms = dayStart + i * HOUR;
    const hod = (ms + IST_OFFSET_MS) / HOUR % 24;
    const phase = Math.cos(((hod - 5.5) / 24) * 2 * Math.PI); // 1 at 05:30 (coldest)
    hours.push({
      t: formatIst(ms),
      ms,
      temp: Math.round((mean - amp * phase) * 10) / 10,
      rh: Math.round((opts.rh ?? 70) + 18 * phase),
      wind: Math.round(((opts.wind ?? 6) * (1 - 0.4 * phase)) * 10) / 10,
    });
  }
  return { lat: p.lat, lon: p.lon, fetchedAt: now.toISOString(), hours };
}
