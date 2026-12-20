/**
 * KisanFrost risk engine: pure, deterministic, no I/O, no AI.
 * The same file runs in the Lambda backend and in the browser fallback, so a
 * farmer sees the same answer whichever path served it.
 *
 * Thresholds come from data/thresholds.json and are SAMPLE values awaiting
 * expert review (see THRESHOLDS_STATUS).
 */
import { thresholdFor, THRESHOLDS_STATUS } from "./catalog";
import type { Forecast } from "./weather";

export type Risk = "LOW" | "MEDIUM" | "HIGH";
const HOUR = 3600_000;
export const WINDOW_HOURS = 24;
export const STALE_HOURS = 6;

export interface HourlyPoint { t: string; ms: number; temp: number }

export interface Assessment {
  risk: Risk;
  /** Lowest air temperature in the next 24 hours. */
  minTempC: number;
  coldestAt: string;
  hoursUntilColdest: number;
  hoursBelowHigh: number;
  hoursBelowMedium: number;
  avgWindKph: number;
  avgHumidity: number;
  thresholds: { high: number; medium: number };
  reasonCodes: string[];
  confidence: "HIGH" | "LOW";
  staleWarning?: string;
  dataAsOf: string;
  /** First hour of the 24 h window (ms). */
  windowStartMs: number;
  windowEndMs: number;
  /** Up to 48 hours from the current hour, for charts. */
  hourly: HourlyPoint[];
  usedDefaultThreshold: boolean;
  thresholdsStatus: "SAMPLE";
  thresholdsNote: string;
}

export function assess(
  f: Forecast, crop: string, now: Date = new Date(), opts: { growthStage?: string } = {},
): Assessment {
  // The hourly slot that contains "now" (IST hours start at :30 UTC, so don't floor UTC).
  const start = f.hours.findIndex((h) => h.ms + HOUR > now.getTime());
  if (start === -1) throw new Error("FORECAST_EXPIRED");
  const win = f.hours.slice(start, start + WINDOW_HOURS);
  if (win.length < 6) throw new Error("FORECAST_TOO_SHORT");

  const { t, usedDefault } = thresholdFor(crop);
  let high = t.highRiskBelowC, medium = t.mediumRiskBelowC;
  const reasons: string[] = [];
  if (opts.growthStage === "flowering" || opts.growthStage === "grain_fill") {
    high *= t.floweringMultiplier; medium *= t.floweringMultiplier;
    reasons.push("SENSITIVE_GROWTH_STAGE");
  }

  let minIdx = 0;
  win.forEach((h, i) => { if (h.temp < win[minIdx]!.temp) minIdx = i; });
  const min = win[minIdx]!;
  const avg = (k: "wind" | "rh") => win.reduce((a, h) => a + h[k], 0) / win.length;
  const avgWind = avg("wind"), avgRh = avg("rh");
  const hoursBelow0 = win.filter((h) => h.temp < 0).length;

  let risk: Risk = "LOW";
  if (min.temp <= high) { risk = "HIGH"; reasons.push("TEMP_BELOW_HIGH_THRESHOLD"); }
  else if (min.temp <= medium) { risk = "MEDIUM"; reasons.push("TEMP_BELOW_MEDIUM_THRESHOLD"); }

  if (hoursBelow0 >= t.criticalHoursBelow0 && risk !== "HIGH") {
    risk = "HIGH"; reasons.push("SUSTAINED_SUB_ZERO_HOURS");
  }
  if (avgWind >= t.windAmplifierKph && min.temp <= medium) {
    if (risk === "LOW") risk = "MEDIUM";
    reasons.push("WIND_AMPLIFICATION");
  }
  if (avgRh >= t.highHumidityThreshold && min.temp <= medium + 2) {
    if (risk === "LOW") risk = "MEDIUM";
    reasons.push("HIGH_HUMIDITY_ICE_RISK");
  }

  const ageH = (now.getTime() - Date.parse(f.fetchedAt)) / HOUR;
  const stale = ageH > STALE_HOURS;

  return {
    risk,
    minTempC: Math.round(min.temp * 10) / 10,
    coldestAt: min.t,
    hoursUntilColdest: Math.max(0, Math.round((min.ms - now.getTime()) / HOUR)),
    hoursBelowHigh: win.filter((h) => h.temp <= high).length,
    hoursBelowMedium: win.filter((h) => h.temp <= medium).length,
    avgWindKph: Math.round(avgWind),
    avgHumidity: Math.round(avgRh),
    thresholds: { high, medium },
    reasonCodes: reasons.length ? reasons : ["NO_SIGNIFICANT_RISK"],
    confidence: stale ? "LOW" : "HIGH",
    staleWarning: stale ? `Forecast is ${Math.round(ageH)} hours old and may not reflect current conditions.` : undefined,
    dataAsOf: f.fetchedAt,
    windowStartMs: win[0]!.ms,
    windowEndMs: win[win.length - 1]!.ms + HOUR,
    hourly: f.hours.slice(start, start + 48).map(({ t, ms, temp }) => ({ t, ms, temp })),
    usedDefaultThreshold: usedDefault,
    thresholdsStatus: "SAMPLE",
    thresholdsNote: THRESHOLDS_STATUS,
  };
}

export const RISK_ORDER: Record<Risk, number> = { LOW: 0, MEDIUM: 1, HIGH: 2 };
