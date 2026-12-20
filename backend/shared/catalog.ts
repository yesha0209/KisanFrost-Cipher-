/**
 * Reference data (states, districts, crops, thresholds, guidance) shared by the
 * Lambda backend AND the browser frontend. Environment-neutral: no Node APIs.
 */
import statesJson from "./data/states.json";
import districtsJson from "./data/districts.json";
import cropsJson from "./data/crops.json";
import thresholdsJson from "./data/thresholds.json";
import guidanceJson from "./data/guidance.json";

export type Lang = "en" | "hi" | "pa" | "mr" | "bn" | "gu" | "ta" | "te" | "kn";
export const LANGS: Lang[] = ["en", "hi", "pa", "mr", "bn", "gu", "ta", "te", "kn"];

export interface State { code: string; name: string; defaultLanguage: Lang }
export interface District { state: string; code: string; name: string; lat: number; lon: number; hq?: boolean }
export interface Crop {
  id: string; nameEn: string; nameLocal: Partial<Record<Lang, string>>;
  states: string[]; frostSensitivity: "LOW" | "MEDIUM" | "HIGH";
}
export interface Threshold {
  highRiskBelowC: number;
  mediumRiskBelowC: number;
  criticalHoursBelow0: number;
  windAmplifierKph: number;
  highHumidityThreshold: number;
  floweringMultiplier: number;
}
export interface Guidance {
  crop: string; state: string; version: number; status: string;
  templateEn: string; templateHi?: string; sourceCitation: string;
}

export const STATES = statesJson as State[];
export const DISTRICTS = districtsJson as District[];
export const CROPS = cropsJson as Crop[];
export const THRESHOLDS = (thresholdsJson as { crops: Record<string, Threshold> }).crops;
export const THRESHOLDS_STATUS = (thresholdsJson as { _status: string })._status;
const GUIDANCE = guidanceJson as Guidance[];

export const listStates = () => STATES;
export const findState = (code: string) => STATES.find((s) => s.code === code);
export const listDistricts = (state: string) => DISTRICTS.filter((d) => d.state === state);
export const findDistrict = (state: string, code: string) =>
  DISTRICTS.find((d) => d.state === state && d.code === code);
export const districtKey = (d: { state: string; code: string }) => `${d.state}#${d.code}`;

/** Crops typically grown in a state. If the data lists none, offer them all. */
export function cropsForState(state?: string): Crop[] {
  if (!state) return CROPS;
  const hit = CROPS.filter((c) => c.states.includes(state));
  return hit.length ? hit : CROPS;
}
export const findCrop = (id: string) => CROPS.find((c) => c.id === id);
export function cropName(id: string, lang: Lang | string = "en"): string {
  const c = findCrop(id);
  if (!c) return id;
  return (c.nameLocal as Record<string, string>)[lang] ?? c.nameEn;
}

/** Threshold for a crop; flags when the generic default had to be used. */
export function thresholdFor(crop: string): { t: Threshold; usedDefault: boolean } {
  const t = THRESHOLDS[crop.toLowerCase()];
  return t ? { t, usedDefault: false } : { t: THRESHOLDS["default"]!, usedDefault: true };
}

export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad, dLon = (bLon - aLon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export function nearestDistrict(lat: number, lon: number): { district: District; km: number } {
  let best = DISTRICTS[0]!, bestKm = Infinity;
  for (const d of DISTRICTS) {
    const km = distanceKm(lat, lon, d.lat, d.lon);
    if (km < bestKm) { best = d; bestKm = km; }
  }
  return { district: best, km: bestKm };
}

export interface Advice {
  /** Sentences, ready to render as a checklist. */
  steps: string[];
  /** Language the text is actually written in (falls back to English). */
  lang: "en" | "hi";
  source: string;
  /** SAMPLE = written as placeholder text, NOT yet approved by agriculture experts. */
  reviewStatus: "SAMPLE" | "REVIEWED";
}

/** Strip the "SAMPLE - must be reviewed" banner so it can be shown separately. */
function splitSentences(raw: string): string[] {
  const noBanner = raw.replace(/^(SAMPLE[^.]*\.|नमूना[^।]*।)\s*/u, "");
  return noBanner.split(/(?<=[.।])\s+/u).map((s) => s.trim()).filter(Boolean);
}

/** Guidance text for a crop, or null when no text exists yet (we never invent advice). */
export function getAdvice(crop: string, state: string, lang: string): Advice | null {
  const g = GUIDANCE.find((x) => x.crop === crop && x.state === state) ??
            GUIDANCE.find((x) => x.crop === crop && x.state === "ALL");
  if (!g) return null;
  const useHi = lang === "hi" && !!g.templateHi;
  return {
    steps: splitSentences(useHi ? g.templateHi! : g.templateEn),
    lang: useHi ? "hi" : "en",
    source: g.sourceCitation,
    reviewStatus: /SAMPLE|नमूना/u.test(g.templateEn + g.sourceCitation) ? "SAMPLE" : "REVIEWED",
  };
}
