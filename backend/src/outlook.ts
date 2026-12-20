/** Shared builder: forecast summary and per-crop risk for one district. */
import { CROPS, cropName, findCrop, getAdvice, thresholdFor, type District } from "../shared/catalog";
import { assess, type Risk } from "../shared/risk";
import { fetchForecasts, istDateString, syntheticForecast, type Forecast } from "../shared/weather";

export interface Daily { date: string; day: string; high: number; low: number; past: boolean }
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const isSynthetic = () => process.env.WEATHER_MODE === "synthetic";

/** 7 days back and 7 days ahead, hourly. */
export async function loadWide(d: District, now: Date): Promise<Forecast> {
  if (isSynthetic()) {
    const low = Math.round((14 - (d.lat - 8) * 0.5) * 10) / 10;
    return syntheticForecast(d, now, Math.max(-3, Math.min(14, low)), { pastDays: 7, days: 7 });
  }
  const [f] = await fetchForecasts([d], { pastDays: 7, forecastDays: 7 });
  if (!f) throw new Error("WEATHER_UNAVAILABLE");
  return f;
}

export function daily(f: Forecast, now: Date): Daily[] {
  const today = istDateString(now);
  const m = new Map<string, number[]>();
  for (const h of f.hours) {
    const k = h.t.slice(0, 10);
    (m.get(k) ?? m.set(k, []).get(k)!).push(h.temp);
  }
  return [...m.entries()].filter(([, v]) => v.length >= 18).map(([date, v]) => ({
    date, day: DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]!,
    high: Math.round(Math.max(...v)), low: Math.round(Math.min(...v)), past: date < today,
  }));
}

export function levelFor(crop: string, lowC: number): Risk {
  const { t } = thresholdFor(crop);
  return lowC <= t.highRiskBelowC ? "HIGH" : lowC <= t.mediumRiskBelowC ? "MEDIUM" : "LOW";
}

/** Map a free-text crop name ("Wheat", "mustard") to a catalog id, or null. */
export function cropIdFor(name: string): string | null {
  const n = name.trim().toLowerCase();
  return CROPS.find((c) => c.id === n || c.nameEn.toLowerCase() === n)?.id ?? null;
}

export function cropOutlook(f: Forecast, now: Date, state: string, cropId: string | null, lang: string) {
  if (!cropId || !findCrop(cropId)) return null;
  try {
    const a = assess(f, cropId, now);
    return {
      cropId, cropName: cropName(cropId, lang), risk: a.risk, minTempC: a.minTempC, coldestAt: a.coldestAt,
      hoursBelowMedium: a.hoursBelowMedium, thresholds: a.thresholds, reasonCodes: a.reasonCodes,
      advice: getAdvice(cropId, state, lang), hourly: a.hourly, staleWarning: a.staleWarning ?? null,
    };
  } catch { return null; }
}

export function current(f: Forecast, now: Date) {
  const h = f.hours.find((x) => x.ms + 3600_000 > now.getTime());
  return h ? { tempC: h.temp, humidity: h.rh, windKph: h.wind, asOf: f.fetchedAt } : null;
}
