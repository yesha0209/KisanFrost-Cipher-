import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { CROPS, DISTRICTS, STATES, findDistrict, findState, listDistricts, type District } from "../shared/catalog";
import { RISK_ORDER, type Risk } from "../shared/risk";
import { cfg, EMAIL_RE, fail, ok, parseJson, sha256, signToken, verifyToken, type Event, type Result } from "./common";
import { istDateString } from "../shared/weather";
import { cropIdFor, cropOutlook, current, daily, levelFor, loadWide } from "./outlook";
import { reply as assistantReply } from "./assistant";
import { getStore, type Item } from "./store";

const SESSION_SECONDS = 30 * 86400;
const MAX_FAILS = 8, LOCK_MS = 15 * 60_000;
const STAGES = ["Sown", "Germination", "Vegetative", "Tillering", "Flowering", "Grain / Pod Fill", "Tuber Bulking", "Maturity", "Harvest"];

const scryptP = (pw: string, salt: Buffer) => new Promise<Buffer>((res, rej) => scrypt(pw, salt, 32, (e, k) => (e ? rej(e) : res(k))));
async function hashPassword(pw: string) { const salt = randomBytes(16); return `s1$${salt.toString("base64url")}$${(await scryptP(pw, salt)).toString("base64url")}`; }
async function checkPassword(pw: string, stored: string) {
  const [v, s, h] = stored.split("$");
  if (v !== "s1" || !s || !h) return false;
  const a = await scryptP(pw, Buffer.from(s, "base64url")), b = Buffer.from(h, "base64url");
  return a.length === b.length && timingSafeEqual(a, b);
}

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const lc = (s: string) => s.toLowerCase();
function resolveDistrict(state: string, district: string): District | undefined {
  const st = STATES.find((s) => lc(s.code) === lc(state) || lc(s.name) === lc(state));
  if (!st) return undefined;
  return listDistricts(st.code).find((d) => lc(d.code) === lc(district) || lc(d.name) === lc(district));
}

const DEFAULT_SETTINGS = { frostThreshold: "3°C", morningBriefing: true, emailAlerts: false, tempUnit: "C", windUnit: "km/h", language: "en" };
function cleanSettings(v: unknown, cur: Record<string, unknown>) {
  const s = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_SETTINGS, ...cur };
  if (typeof s.frostThreshold === "string" && /^-?\d{1,2}(\.\d)?°?C?$/.test(s.frostThreshold)) out.frostThreshold = s.frostThreshold.endsWith("C") ? s.frostThreshold : `${parseFloat(s.frostThreshold)}°C`;
  if (typeof s.morningBriefing === "boolean") out.morningBriefing = s.morningBriefing;
  if (typeof s.emailAlerts === "boolean") out.emailAlerts = s.emailAlerts;
  if (s.tempUnit === "C" || s.tempUnit === "F") out.tempUnit = s.tempUnit;
  if (s.windUnit === "km/h" || s.windUnit === "m/s") out.windUnit = s.windUnit;
  if (s.language === "en" || s.language === "hi" || s.language === "pa") out.language = s.language;
  return out;
}

function publicUser(u: Item) {
  const d = findDistrict(u.state, u.district), st = findState(u.state);
  return {
    id: u.id, fullName: u.fullName, email: u.email, mobile: u.mobile ?? "", village: u.village ?? "",
    state: { code: u.state, name: st?.name ?? u.state }, district: { code: u.district, name: d?.name ?? u.district },
    settings: { ...DEFAULT_SETTINGS, ...(u.settings ?? {}) }, createdAt: u.createdAt,
  };
}

async function authed(e: Event): Promise<{ user: Item } | { err: Result }> {
  const h = e.headers ?? {};
  const raw = h.authorization ?? h.Authorization ?? "";
  const m = /^Bearer (.+)$/.exec(raw);
  const p = m ? verifyToken<{ uid: string; purpose: string }>(m[1]!, SESSION_SECONDS) : null;
  if (!p || p.purpose !== "SESSION") return { err: fail(401, "UNAUTHORIZED", "Please sign in again.") };
  const u = await getStore().get(`USER#${p.uid}`, "PROFILE");
  if (!u) return { err: fail(401, "UNAUTHORIZED", "Please sign in again.") };
  return { user: u };
}
const session = (uid: string) => signToken({ uid, purpose: "SESSION" });

// ── handlers ─────────────────────────────────────────────────────────────
async function signup(e: Event): Promise<Result> {
  const p = parseJson(e); if (!p.ok) return fail(400, "INVALID_JSON", "The request body must be a JSON object");
  const b = p.value, fullName = str(b.fullName, 100), email = str(b.email, 254).toLowerCase(), mobile = str(b.mobile, 15).replace(/[\s-]/g, "");
  const password = typeof b.password === "string" ? b.password : "";
  const d = resolveDistrict(str(b.state), str(b.district));
  const problems: string[] = [];
  if (fullName.length < 2) problems.push("Please enter your full name.");
  if (!EMAIL_RE.test(email)) problems.push("Please enter a valid email address.");
  if (mobile && !/^\+?\d{10,13}$/.test(mobile)) problems.push("Please enter a valid mobile number or leave it empty.");
  if (password.length < 8 || password.length > 128) problems.push("Password must be 8 to 128 characters.");
  if (!d) problems.push("Please choose a state and district from the list.");
  if (problems.length || !d) return fail(400, "VALIDATION_ERROR", problems.join(" "));

  const store = getStore(), emailHash = sha256(email);
  const [existing] = await store.query({ index: "GSI1", pk: `UMAIL#${emailHash}`, limit: 1 });
  if (existing) return fail(409, "EMAIL_TAKEN", "An account with this email already exists. Try signing in.");
  const id = randomUUID(), now = new Date().toISOString();
  await store.put({
    PK: `USER#${id}`, SK: "PROFILE", entityType: "USER", id, fullName, email, emailHash, mobile,
    state: d.state, district: d.code, village: str(b.village, 80), passHash: await hashPassword(password),
    settings: { ...DEFAULT_SETTINGS, language: "en" }, createdAt: now,
    GSI1PK: `UMAIL#${emailHash}`, GSI1SK: "PROFILE", GSI2PK: `STATE#${d.state}#DIST#${d.code}`, GSI2SK: `USER#${id}`,
  });
  await store.put({
    PK: `USER#${id}`, SK: `NOTIF#${istDateString(new Date())}#0welcome`, entityType: "NOTIFICATION", unread: true, createdAt: now,
    title: "Welcome to KisanFrost", body: `Your workspace is set up for ${d.name}. Add your crops to get a risk reading for each one.`, kind: "info",
  });
  return ok({ token: session(id), user: publicUser((await store.get(`USER#${id}`, "PROFILE"))!) });
}

async function login(e: Event): Promise<Result> {
  const p = parseJson(e); if (!p.ok) return fail(400, "INVALID_JSON", "The request body must be a JSON object");
  const email = str(p.value.email, 254).toLowerCase(), password = typeof p.value.password === "string" ? p.value.password : "";
  if (!email || !password) return fail(400, "VALIDATION_ERROR", "Please enter your email and password.");
  const store = getStore(), h = sha256(email);
  const lock = await store.get(`LOGIN#${h}`, "FAILS");
  if (lock && lock.until && Date.now() < lock.until) return fail(429, "TOO_MANY_ATTEMPTS", "Too many wrong attempts. Please wait 15 minutes and try again.");
  const [u] = await store.query({ index: "GSI1", pk: `UMAIL#${h}`, limit: 1 });
  const good = u ? await checkPassword(password, u.passHash) : (await scryptP(password, Buffer.alloc(16)), false);
  if (!good) {
    const n = (lock?.n ?? 0) + 1;
    await store.put({ PK: `LOGIN#${h}`, SK: "FAILS", n: n >= MAX_FAILS ? 0 : n, until: n >= MAX_FAILS ? Date.now() + LOCK_MS : 0, ttl: Math.floor(Date.now() / 1000) + 86400 });
    return fail(401, "BAD_CREDENTIALS", "Email or password is not correct.");
  }
  if (lock) await store.delete(`LOGIN#${h}`, "FAILS");
  return ok({ token: session(u!.id), user: publicUser(u!) });
}

async function getMe(e: Event) { const a = await authed(e); return "err" in a ? a.err : ok(publicUser(a.user)); }

async function putMe(e: Event): Promise<Result> {
  const a = await authed(e); if ("err" in a) return a.err; const u = a.user;
  const p = parseJson(e); if (!p.ok) return fail(400, "INVALID_JSON", "The request body must be a JSON object");
  const b = p.value, set: Item = {};
  if (b.fullName !== undefined) { const v = str(b.fullName, 100); if (v.length < 2) return fail(400, "VALIDATION_ERROR", "Please enter your full name."); set.fullName = v; }
  if (b.mobile !== undefined) { const v = str(b.mobile, 15).replace(/[\s-]/g, ""); if (v && !/^\+?\d{10,13}$/.test(v)) return fail(400, "VALIDATION_ERROR", "Please enter a valid mobile number."); set.mobile = v; }
  if (b.village !== undefined) set.village = str(b.village, 80);
  if (b.state !== undefined || b.district !== undefined) {
    const d = resolveDistrict(str(b.state ?? u.state), str(b.district ?? ""));
    if (!d) return fail(400, "VALIDATION_ERROR", "Please choose a state and district from the list.");
    Object.assign(set, { state: d.state, district: d.code, GSI2PK: `STATE#${d.state}#DIST#${d.code}` });
  }
  if (b.settings !== undefined) set.settings = cleanSettings(b.settings, u.settings ?? {});
  if (Object.keys(set).length) await getStore().update(`USER#${u.id}`, "PROFILE", set);
  return ok(publicUser((await getStore().get(`USER#${u.id}`, "PROFILE"))!));
}

async function deleteMe(e: Event): Promise<Result> {
  const a = await authed(e); if ("err" in a) return a.err; const u = a.user;
  const store = getStore();
  for (const it of await store.query({ pk: `USER#${u.id}` })) await store.delete(it.PK, it.SK);
  return ok({ deleted: true });
}

// crops
const byAge = (a: Item, b: Item) => String(a.createdAt).localeCompare(String(b.createdAt));
const pubCrop = (c: Item) => ({ id: c.id, name: c.name, stage: c.stage, sownDate: c.sownDate });
function cleanCrop(b: Record<string, unknown>): { name: string; stage: string; sownDate: string } | string {
  const name = str(b.name, 40), stage = str(b.stage, 30), sownDate = str(b.sownDate, 10);
  if (!name) return "Please enter the crop name.";
  if (!STAGES.includes(stage)) return "Please choose a growth stage from the list.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sownDate) || Number.isNaN(Date.parse(sownDate))) return "Please enter the sowing date.";
  return { name, stage, sownDate };
}
async function listCrops(e: Event) {
  const a = await authed(e); if ("err" in a) return a.err; const u = a.user;
  return ok((await getStore().query({ pk: `USER#${u.id}`, skPrefix: "CROP#" })).sort(byAge).map(pubCrop));
}
async function saveCrop(e: Event, id?: string): Promise<Result> {
  const a = await authed(e); if ("err" in a) return a.err; const u = a.user;
  const p = parseJson(e); if (!p.ok) return fail(400, "INVALID_JSON", "The request body must be a JSON object");
  const c = cleanCrop(p.value); if (typeof c === "string") return fail(400, "VALIDATION_ERROR", c);
  const store = getStore();
  if (id) {
    if (!(await store.get(`USER#${u.id}`, `CROP#${id}`))) return fail(404, "NOT_FOUND", "Crop not found.");
    await store.update(`USER#${u.id}`, `CROP#${id}`, { ...c, cropId: cropIdFor(c.name) ?? undefined });
    return ok(pubCrop((await store.get(`USER#${u.id}`, `CROP#${id}`))!));
  }
  if ((await store.query({ pk: `USER#${u.id}`, skPrefix: "CROP#" })).length >= 30) return fail(400, "LIMIT", "You can keep up to 30 crops.");
  const nid = randomUUID().slice(0, 8);
  const item = { PK: `USER#${u.id}`, SK: `CROP#${nid}`, entityType: "CROP", id: nid, ...c, cropId: cropIdFor(c.name) ?? undefined, createdAt: new Date().toISOString() };
  await store.put(item);
  return ok(pubCrop(item));
}
async function deleteCrop(e: Event, id: string) {
  const a = await authed(e); if ("err" in a) return a.err; const u = a.user;
  await getStore().delete(`USER#${u.id}`, `CROP#${id}`);
  return ok({ deleted: true });
}

// notifications
const pubNotif = (n: Item) => ({ id: n.SK, title: n.title, body: n.body, unread: !!n.unread, kind: n.kind ?? "info", createdAt: n.createdAt });
async function listNotifs(e: Event) {
  const a = await authed(e); if ("err" in a) return a.err; const u = a.user;
  return ok((await getStore().query({ pk: `USER#${u.id}`, skPrefix: "NOTIF#", desc: true, limit: 50 })).map(pubNotif));
}
async function readNotifs(e: Event): Promise<Result> {
  const a = await authed(e); if ("err" in a) return a.err; const u = a.user;
  const p = parseJson(e); const b = p.ok ? p.value : {};
  const store = getStore();
  const rows = await store.query({ pk: `USER#${u.id}`, skPrefix: "NOTIF#", desc: true, limit: 50 });
  for (const r of rows) if (r.unread && (b.all === true || r.SK === b.id)) await store.update(r.PK, r.SK, { unread: false });
  return ok({ ok: true });
}

// weather
async function outlook(d: District, cropNames: string[], lang: string) {
  const now = new Date();
  const f = await loadWide(d, now);
  const crops = cropNames.map((n) => ({ name: n, cropId: cropIdFor(n) }));
  return {
    now, f,
    payload: {
      district: { code: d.code, name: d.name, state: d.state }, asOf: f.fetchedAt, current: current(f, now), daily: daily(f, now),
      crops: crops.map((c) => ({ name: c.name, outlook: cropOutlook(f, now, d.state, c.cropId, lang) })),
    },
  };
}
async function overview(e: Event): Promise<Result> {
  const a = await authed(e); if ("err" in a) return a.err; const u = a.user;
  const d = findDistrict(u.state, u.district); if (!d) return fail(404, "DISTRICT_NOT_FOUND", "District not found.");
  const store = getStore();
  const crops = (await store.query({ pk: `USER#${u.id}`, skPrefix: "CROP#" })).sort(byAge);
  const lang = u.settings?.language ?? "en";
  try {
    const o = await outlook(d, crops.map((c) => c.name), lang);
    const unread = (await store.query({ pk: `USER#${u.id}`, skPrefix: "NOTIF#", limit: 50 })).filter((n) => n.unread).length;
    return ok({
      ...o.payload, unread,
      crops: crops.map((c, i) => ({ ...pubCrop(c), outlook: o.payload.crops[i]!.outlook })),
    }, { "Cache-Control": "private, max-age=60" });
  } catch { return fail(503, "WEATHER_UNAVAILABLE", "The forecast is not available right now. Please try again shortly."); }
}
async function forecast(e: Event): Promise<Result> {
  const q = e.queryStringParameters ?? {};
  const d = resolveDistrict(q.state ?? "", q.district ?? "");
  if (!d) return fail(404, "DISTRICT_NOT_FOUND", "State or district not found.");
  const names = (q.crops ?? "wheat").split(",").slice(0, 6);
  try { return ok((await outlook(d, names, q.lang ?? "en")).payload, { "Cache-Control": "public, max-age=300" }); }
  catch { return fail(503, "WEATHER_UNAVAILABLE", "The forecast is not available right now. Please try again shortly."); }
}
async function reports(e: Event): Promise<Result> {
  const a = await authed(e); if ("err" in a) return a.err; const u = a.user;
  const d = findDistrict(u.state, u.district); if (!d) return fail(404, "DISTRICT_NOT_FOUND", "District not found.");
  const crops = await getStore().query({ pk: `USER#${u.id}`, skPrefix: "CROP#" });
  const crop = (e.queryStringParameters?.crop && cropIdFor(e.queryStringParameters.crop)) || crops.map((c) => cropIdFor(c.name)).find(Boolean) || "wheat";
  try {
    const now = new Date(), f = await loadWide(d, now);
    const past = daily(f, now).filter((x) => x.past).reverse();
    const records = past.map((x) => ({ date: x.date, low: x.low, high: x.high, level: levelFor(crop, x.low) }));
    return ok({
      district: d.name, crop, records, nightsAtRisk: records.filter((r) => r.level !== "LOW").length,
      coldest: records.length ? Math.min(...records.map((r) => r.low)) : null,
      note: "Daily lows are the weather model's own values for your district, not readings from your field. Levels use sample crop thresholds.",
    });
  } catch { return fail(503, "WEATHER_UNAVAILABLE", "The forecast is not available right now. Please try again shortly."); }
}

async function assistant(e: Event): Promise<Result> {
  const a = await authed(e); if ("err" in a) return a.err; const u = a.user;
  const p = parseJson(e); if (!p.ok) return fail(400, "INVALID_JSON", "The request body must be a JSON object");
  const msg = str(p.value.message, 500); if (!msg) return fail(400, "VALIDATION_ERROR", "Please type a question.");
  const lang = ["en", "hi", "pa"].includes(str(p.value.lang)) ? str(p.value.lang) : "en";
  const d = findDistrict(u.state, u.district)!;
  const crops = await getStore().query({ pk: `USER#${u.id}`, skPrefix: "CROP#" });
  const asked = CROPS.find((c) => msg.toLowerCase().includes(c.nameEn.toLowerCase()))?.id;
  const cropId = asked ?? crops.map((c) => cropIdFor(c.name)).find(Boolean) ?? "wheat";
  try {
    const now = new Date(), f = await loadWide(d, now);
    const o = cropOutlook(f, now, d.state, cropId, lang);
    const lows = daily(f, now).filter((x) => !x.past).slice(0, 7).map((x) => x.low);
    return ok({
      reply: assistantReply(msg, {
        lang, district: d.name, crop: o?.cropName ?? null, risk: o?.risk ?? null, minTempC: o?.minTempC ?? null, coldestAt: o?.coldestAt ?? null,
        steps: o?.advice?.steps ?? [], adviceSample: o?.advice?.reviewStatus !== "REVIEWED", medium: o?.thresholds.medium ?? null, high: o?.thresholds.high ?? null, weekLows: lows,
      }),
      basedOn: { district: d.name, crop: cropId, asOf: f.fetchedAt },
    });
  } catch { return fail(503, "WEATHER_UNAVAILABLE", "The forecast is not available right now. Please try again shortly."); }
}

export const handler = async (e: Event): Promise<Result> => {
  const method = (e.requestContext?.http?.method ?? "GET").toUpperCase(), path = e.rawPath.replace(/\/+$/, "");
  try {
    if (method === "POST" && path === "/v1/auth/signup") return await signup(e);
    if (method === "POST" && path === "/v1/auth/login") return await login(e);
    if (path === "/v1/me") return method === "GET" ? await getMe(e) : method === "PUT" ? await putMe(e) : method === "DELETE" ? await deleteMe(e) : fail(405, "METHOD", "Method not allowed");
    if (path === "/v1/crops") return method === "GET" ? await listCrops(e) : method === "POST" ? await saveCrop(e) : fail(405, "METHOD", "Method not allowed");
    const cm = /^\/v1\/crops\/([A-Za-z0-9-]{1,40})$/.exec(path);
    if (cm) return method === "PUT" ? await saveCrop(e, cm[1]) : method === "DELETE" ? await deleteCrop(e, cm[1]!) : fail(405, "METHOD", "Method not allowed");
    if (path === "/v1/notifications" && method === "GET") return await listNotifs(e);
    if (path === "/v1/notifications/read" && method === "POST") return await readNotifs(e);
    if (path === "/v1/overview" && method === "GET") return await overview(e);
    if (path === "/v1/forecast" && method === "GET") return await forecast(e);
    if (path === "/v1/reports" && method === "GET") return await reports(e);
    if (path === "/v1/assistant" && method === "POST") return await assistant(e);
    return fail(404, "NOT_FOUND", "No such route");
  } catch (err) {
    console.log(JSON.stringify({ level: "error", msg: "account handler failed", err: (err as Error).message }));
    return fail(500, "SERVER_ERROR", "Something went wrong. Please try again.");
  }
};
export { RISK_ORDER, DISTRICTS, cfg };
export type { Risk };
