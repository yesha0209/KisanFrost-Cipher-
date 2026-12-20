/** Thin client for the KisanFrost API. When VITE_API_URL is empty the app runs on sample data only. */
const BASE = ((import.meta.env.VITE_API_URL as string | undefined) || "").replace(/\/+$/, "");
export const API_ON = BASE.length > 0;
const KEY = "kisanfrost.session.v1";

export const loadSession = (): string | null => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const saveSession = (t: string) => { try { localStorage.setItem(KEY, t); } catch { /* storage may be blocked */ } };
export const clearSession = () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } };

export class ApiError extends Error { constructor(message: string, public status: number, public code: string) { super(message); } }

async function call<T>(method: string, path: string, opts: { body?: unknown; token?: string | null } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: { ...(opts.body ? { "Content-Type": "application/json" } : {}), ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new ApiError("Could not reach the server. Check your connection and try again.", 0, "NETWORK");
  }
  const j = await res.json().catch(() => null);
  if (!res.ok || !j || j.error) throw new ApiError(j?.error?.message ?? `Request failed (${res.status})`, res.status, j?.error?.code ?? "ERROR");
  return j.data as T;
}

export interface ApiUser {
  id: string; fullName: string; email: string; mobile: string; village: string;
  state: { code: string; name: string }; district: { code: string; name: string };
  settings: { frostThreshold: string; morningBriefing: boolean; emailAlerts: boolean; tempUnit: "C" | "F"; windUnit: "km/h" | "m/s"; language: string };
}
export interface CropOutlook {
  cropId: string; cropName: string; risk: "LOW" | "MEDIUM" | "HIGH"; minTempC: number; coldestAt: string;
  hoursBelowMedium: number; thresholds: { high: number; medium: number };
  advice: { steps: string[]; source: string; reviewStatus: string } | null;
}
export interface Daily { date: string; day: string; high: number; low: number; past: boolean }
export interface Overview {
  district: { code: string; name: string; state: string }; asOf: string;
  current: { tempC: number; humidity: number; windKph: number } | null; daily: Daily[]; unread?: number;
  crops: { id: string; name: string; stage: string; sownDate: string; outlook: CropOutlook | null }[];
}
export interface Forecast { current: Overview["current"]; daily: Daily[]; crops: { name: string; outlook: CropOutlook | null }[] }
export interface ReportData { records: { date: string; low: number; high: number; level: "LOW" | "MEDIUM" | "HIGH" }[]; nightsAtRisk: number; coldest: number | null; note: string }
export interface Notif { id: string; title: string; body: string; unread: boolean; kind: string }
export interface CropRec { id: string; name: string; stage: string; sownDate: string }

export const api = {
  signup: (b: Record<string, string>) => call<{ token: string; user: ApiUser }>("POST", "/v1/auth/signup", { body: b }),
  login: (email: string, password: string) => call<{ token: string; user: ApiUser }>("POST", "/v1/auth/login", { body: { email, password } }),
  me: (t: string) => call<ApiUser>("GET", "/v1/me", { token: t }),
  updateMe: (t: string, b: unknown) => call<ApiUser>("PUT", "/v1/me", { token: t, body: b }),
  overview: (t: string) => call<Overview>("GET", "/v1/overview", { token: t }),
  forecast: (state: string, district: string, crops: string) => call<Forecast>("GET", `/v1/forecast?state=${encodeURIComponent(state)}&district=${encodeURIComponent(district)}&crops=${encodeURIComponent(crops)}`),
  reports: (t: string) => call<ReportData>("GET", "/v1/reports", { token: t }),
  crops: (t: string) => call<CropRec[]>("GET", "/v1/crops", { token: t }),
  addCrop: (t: string, b: unknown) => call<CropRec>("POST", "/v1/crops", { token: t, body: b }),
  editCrop: (t: string, id: string, b: unknown) => call<CropRec>("PUT", `/v1/crops/${id}`, { token: t, body: b }),
  delCrop: (t: string, id: string) => call<{ deleted: boolean }>("DELETE", `/v1/crops/${id}`, { token: t }),
  notifs: (t: string) => call<Notif[]>("GET", "/v1/notifications", { token: t }),
  readNotifs: (t: string, b: { id?: string; all?: boolean }) => call<{ ok: boolean }>("POST", "/v1/notifications/read", { token: t, body: b }),
  assistant: (t: string, message: string, lang: string) => call<{ reply: string }>("POST", "/v1/assistant", { token: t, body: { message, lang } }),
};
