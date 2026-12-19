/**
 * KisanFrost Risk Engine
 *
 * Pure, deterministic, side-effect-free function.
 * No AWS calls, no randomness — fully unit-testable.
 *
 * Risk is computed from weather data against crop-specific thresholds.
 * Bedrock is NEVER involved in risk level decisions.
 */

import type { RiskLevel, RiskAssessment, WeatherSnapshot } from "../types/index.js";
import { DEFAULT_THRESHOLDS, type CropThreshold } from "./thresholds.js";

const DISCLAIMER =
  "This is an advisory service only. Risk assessments are based on weather " +
  "forecast data and crop thresholds reviewed by agricultural experts. " +
  "Always consult your local Krishi Vigyan Kendra (KVK) before taking " +
  "critical decisions. KisanFrost does not guarantee outcomes.";

const DATA_STALE_HOURS = 6;

export interface RiskEngineInput {
  snapshot: WeatherSnapshot;
  crop: string;
  growthStage?: string;
  threshold?: CropThreshold;   // loaded from DynamoDB; falls back to defaults
}

export interface RiskEngineOutput {
  assessment: RiskAssessment;
}

/**
 * Assess frost/cold-wave risk for a crop given a weather snapshot.
 * Returns a full RiskAssessment including reason codes and confidence.
 */
export function assessRisk(input: RiskEngineInput): RiskEngineOutput {
  const { snapshot, crop, growthStage, threshold } = input;

  // Use provided threshold or fall back to crop default or generic default
  const t: CropThreshold =
    threshold ??
    DEFAULT_THRESHOLDS[crop.toLowerCase()] ??
    DEFAULT_THRESHOLDS["default"]!;

  const reasonCodes: string[] = [];
  let effectiveHighThreshold = t.highRiskBelowC;
  let effectiveMediumThreshold = t.mediumRiskBelowC;

  // Adjust thresholds during sensitive growth stages
  if (growthStage === "flowering" || growthStage === "grain_fill") {
    effectiveHighThreshold = effectiveHighThreshold * t.floweringMultiplier;
    effectiveMediumThreshold =
      effectiveMediumThreshold * t.floweringMultiplier;
    reasonCodes.push("SENSITIVE_GROWTH_STAGE");
  }

  // ─── Determine base risk from temperature ──────────────────────────────────
  let riskLevel: RiskLevel = "LOW";

  if (snapshot.minTempC <= effectiveHighThreshold) {
    riskLevel = "HIGH";
    reasonCodes.push("TEMP_BELOW_HIGH_THRESHOLD");
  } else if (snapshot.minTempC <= effectiveMediumThreshold) {
    riskLevel = "MEDIUM";
    reasonCodes.push("TEMP_BELOW_MEDIUM_THRESHOLD");
  }

  // ─── Critical hours below 0°C escalate to HIGH ────────────────────────────
  if (
    snapshot.hoursBelow0 >= t.criticalHoursBelow0 &&
    riskLevel !== "HIGH"
  ) {
    riskLevel = "HIGH";
    reasonCodes.push("SUSTAINED_SUB_ZERO_HOURS");
  }

  // ─── Wind amplification ───────────────────────────────────────────────────
  if (
    snapshot.avgWindKph >= t.windAmplifierKph &&
    snapshot.minTempC <= effectiveMediumThreshold
  ) {
    if (riskLevel === "LOW") riskLevel = "MEDIUM";
    reasonCodes.push("WIND_AMPLIFICATION");
  }

  // ─── High humidity increases ice crystal risk ─────────────────────────────
  if (
    snapshot.avgHumidity >= t.highHumidityThreshold &&
    snapshot.minTempC <= effectiveMediumThreshold + 2
  ) {
    if (riskLevel === "LOW") riskLevel = "MEDIUM";
    reasonCodes.push("HIGH_HUMIDITY_ICE_RISK");
  }

  // ─── Confidence: stale data downgrades confidence ─────────────────────────
  const fetchedAt = new Date(snapshot.fetchedAt);
  const ageHours =
    (Date.now() - fetchedAt.getTime()) / (1000 * 60 * 60);
  const isStale = ageHours > DATA_STALE_HOURS;

  const confidence: RiskAssessment["confidence"] = isStale ? "LOW" : "HIGH";
  const staleWarning = isStale
    ? `Weather data is ${Math.round(ageHours)} hours old. Risk assessment may not reflect current conditions.`
    : undefined;

  const assessment: RiskAssessment = {
    riskLevel,
    minTemperatureC: snapshot.minTempC,
    forecastWindow: "next 24 hours",
    reasonCodes:
      reasonCodes.length > 0 ? reasonCodes : ["NO_SIGNIFICANT_RISK"],
    confidence,
    dataAsOf: snapshot.fetchedAt,
    staleWarning,
    inputSnapshot: snapshot,
    disclaimer: DISCLAIMER,
  };

  return { assessment };
}
