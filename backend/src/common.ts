import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export type Event = Pick<APIGatewayProxyEventV2, "rawPath" | "queryStringParameters" | "body"> & {
  headers?: Record<string, string | undefined>;
  isBase64Encoded?: boolean;
  requestContext?: Partial<APIGatewayProxyEventV2["requestContext"]>;
};
export type Result = APIGatewayProxyResultV2;

/** Read config lazily so tests can change process.env between calls. */
export const cfg = {
  get frontendUrl() { return (process.env.FRONTEND_URL ?? "http://localhost:5173").replace(/\/+$/, ""); },
  get autoConfirm() { return (process.env.AUTO_CONFIRM ?? "true") === "true"; },
  get fromEmail() { return process.env.FROM_EMAIL ?? ""; },
  get hmacSecret() { return process.env.HMAC_SECRET ?? ""; },
  get alertMinRisk() { return (process.env.ALERT_MIN_RISK ?? "MEDIUM") as "MEDIUM" | "HIGH"; },
  get region() { return process.env.AWS_REGION ?? "ap-south-1"; },
};

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8" };

export const ok = (data: unknown, extra: Record<string, string> = {}): Result => ({
  statusCode: 200, headers: { ...JSON_HEADERS, ...extra }, body: JSON.stringify({ data }),
});
export const created = (data: unknown, status = 202): Result => ({
  statusCode: status, headers: JSON_HEADERS, body: JSON.stringify({ data }),
});
export const fail = (status: number, code: string, message: string): Result => ({
  statusCode: status, headers: JSON_HEADERS, body: JSON.stringify({ error: { code, message } }),
});
export const redirect = (to: string): Result => ({ statusCode: 302, headers: { Location: to }, body: "" });

export function log(level: "info" | "warn" | "error", msg: string, extra: Record<string, unknown> = {}) {
  // Never pass e-mail addresses or names in `extra`.
  console.log(JSON.stringify({ level, msg, ...extra }));
}

export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

// ── signed tokens (confirm / unsubscribe) ──
function secret(): string {
  const s = cfg.hmacSecret;
  if (!s || s.length < 16) throw new Error("HMAC_SECRET is not configured");
  return s;
}
export function signToken(payload: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000) })).toString("base64url");
  const sig = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}
export function verifyToken<T extends Record<string, unknown>>(token: string, maxAgeSec?: number): (T & { iat: number }) | null {
  try {
    const [body, sig] = token.split(".");
    if (!body || !sig) return null;
    const expected = createHmac("sha256", secret()).update(body).digest("base64url");
    const a = Buffer.from(sig), b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T & { iat: number };
    if (maxAgeSec && Date.now() / 1000 - payload.iat > maxAgeSec) return null;
    return payload;
  } catch { return null; }
}

/** Base URL of this API, used to build links inside e-mails. */
export function apiBase(e: Event): string {
  if (process.env.API_BASE_URL) return process.env.API_BASE_URL.replace(/\/+$/, "");
  const rc = e.requestContext;
  const host = rc?.domainName ?? "localhost";
  const proto = host.startsWith("localhost") ? "http" : "https";
  const stage = rc?.stage && rc.stage !== "$default" ? `/${rc.stage}` : "";
  return `${proto}://${host}${stage}`;
}

export function parseJson(e: Event): { ok: true; value: Record<string, unknown> } | { ok: false } {
  try {
    const raw = e.isBase64Encoded ? Buffer.from(e.body ?? "", "base64").toString("utf8") : (e.body ?? "");
    const v = JSON.parse(raw || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? { ok: true, value: v } : { ok: false };
  } catch { return { ok: false }; }
}

export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
