/**
 * Scheduled pipeline (EventBridge, every 6 hours). One run does:
 *   1. fetch forecasts for every district (batched)        -> cached snapshots (feeds Field Lens)
 *   2. evening only: log one prediction per district+crop  -> feeds the track record
 *   3. evening only: e-mail subscribers whose risk is MEDIUM or HIGH (max one per day)
 *   4. check old predictions against what the weather model later reported
 *
 * Manual / demo invoke (nothing is written to snapshots or the track record):
 *   aws lambda invoke --function-name <PipelineFunction> --cli-binary-format raw-in-base64-out \
 *     --payload '{"demoMinTempC": -1, "district": "PB#LDH"}' out.json
 */
import { CROPS, DISTRICTS, cropName, districtKey, findDistrict, getAdvice, type District } from "../shared/catalog";
import { assess, RISK_ORDER } from "../shared/risk";
import { formatIst, istDateString, istHour, syntheticForecast, type Forecast } from "../shared/weather";
import { cfg, log, signToken } from "./common";
import { fetchMany, saveSnapshot } from "./forecasts";
import { getMailer } from "./mailer";
import { buildAlertMail } from "./messages";
import { getStore, type Item } from "./store";

const HOUR = 3600_000, DAY = 86400;

export interface PipelineEvent {
  /** Pretend the coming night's low is this many degrees C. Alerts are sent; nothing else is stored. */
  demoMinTempC?: number;
  /** Limit the run to one district, e.g. "PB#LDH". */
  district?: string;
  /** Treat this run as an evening run regardless of the clock. */
  forceEvening?: boolean;
}
export interface PipelineSummary {
  districts: number; snapshots: number; predictions: number;
  alertsSent: number; alertsSkipped: number; notifications?: number; verified: number; demo: boolean; evening: boolean;
}

/** Lambda entry point. (Lambda passes a context object as the 2nd argument, so `now` is not a parameter here.) */
export const handler = (event: PipelineEvent = {}): Promise<PipelineSummary> => runPipeline(event ?? {}, new Date());

export async function runPipeline(event: PipelineEvent = {}, now = new Date()): Promise<PipelineSummary> {
  const store = getStore();
  const demo = typeof event.demoMinTempC === "number";
  const hour = istHour(now);
  const evening = demo || !!event.forceEvening || (hour >= 15 && hour <= 21);
  const ds = event.district
    ? DISTRICTS.filter((d) => districtKey(d) === event.district)
    : DISTRICTS;

  const forecasts: Map<string, Forecast> = demo
    ? new Map(ds.map((d) => [districtKey(d), syntheticForecast(d, now, event.demoMinTempC!)]))
    : await fetchMany(ds, now);

  const s: PipelineSummary = {
    districts: forecasts.size, snapshots: 0, predictions: 0,
    alertsSent: 0, alertsSkipped: 0, verified: 0, demo, evening,
  };

  for (const d of ds) {
    const f = forecasts.get(districtKey(d));
    if (!f) continue;

    if (!demo) {
      await saveSnapshot(d, f, now);
      s.snapshots++;
      if (evening) s.predictions += await logPredictions(d, f, now);
    }
    if (evening) {
      const r = await sendAlerts(d, f, now, demo);
      s.alertsSent += r.sent; s.alertsSkipped += r.skipped;
    }
    s.notifications = (s.notifications ?? 0) + (await notifyUsers(d, f, now, demo));
  }

  if (!demo) s.verified = await verifyPredictions(now);
  log("info", "pipeline finished", { ...s });
  return s;
}

async function logPredictions(d: District, f: Forecast, now: Date): Promise<number> {
  const store = getStore();
  const date = istDateString(now);
  let n = 0;
  await Promise.all(CROPS.map(async (c) => {
    try {
      const a = assess(f, c.id, now);
      const first = await store.put({
        PK: `PRED#${districtKey(d)}#${c.id}`, SK: date, entityType: "PREDICTION",
        GSI3PK: "PRED#PENDING", GSI3SK: new Date(a.windowEndMs).toISOString(),
        state: d.state, district: d.code, crop: c.id,
        predictedRisk: a.risk, predictedMinC: a.minTempC,
        windowStartMs: a.windowStartMs, windowEndMs: a.windowEndMs,
        issuedAt: now.toISOString(), ttl: Math.floor(now.getTime() / 1000) + 90 * DAY,
      }, { ifNotExists: true });
      if (first) n++;
    } catch { /* forecast too short for this district: skip */ }
  }));
  return n;
}

/** In-app notifications (and optional e-mail) for signed-in users of this district. One per crop per day. */
async function notifyUsers(d: District, f: Forecast, now: Date, demo: boolean): Promise<number> {
  const store = getStore();
  const date = istDateString(now);
  const rows = await store.query({ index: "GSI2", pk: `STATE#${d.state}#DIST#${d.code}` });
  let n = 0;
  for (const u of rows.filter((r) => r.entityType === "USER")) {
    const crops = await store.query({ pk: `USER#${u.id}`, skPrefix: "CROP#" });
    const ids = [...new Set(crops.map((c) => c.cropId as string | undefined).filter((x): x is string => !!x))];
    const personal = parseFloat(String(u.settings?.frostThreshold ?? "3"));
    for (const id of ids) {
      let a;
      try { a = assess(f, id, now); } catch { continue; }
      const atRisk = RISK_ORDER[a.risk] >= RISK_ORDER.MEDIUM || (Number.isFinite(personal) && a.minTempC <= personal);
      if (!atRisk) continue;
      const nm = cropName(id, "en");
      const first = await store.put({
        PK: `USER#${u.id}`, SK: `NOTIF#${date}#${id}${demo ? `-demo${now.getTime()}` : ""}`, entityType: "NOTIFICATION", unread: true,
        createdAt: now.toISOString(), kind: a.risk.toLowerCase(), ttl: Math.floor(now.getTime() / 1000) + 60 * DAY,
        title: `${a.risk === "LOW" ? "Cold night" : a.risk[0] + a.risk.slice(1).toLowerCase() + " frost risk"}: ${nm} in ${d.name}`,
        body: `The lowest temperature in the next 24 hours is about ${a.minTempC}°C. This is a district forecast with sample crop thresholds, not an official warning. Check your field and confirm with your local KVK.`,
      }, { ifNotExists: true });
      if (!first) continue;
      n++;
      if (u.settings?.emailAlerts && u.email && cfg.fromEmail) {
        const mail = buildAlertMail({
          lang: u.settings?.language ?? "en", state: d.state, district: d.code, crop: id, a,
          advice: getAdvice(id, d.state, u.settings?.language ?? "en"), unsubscribeUrl: `${cfg.frontendUrl}/#settings`,
        });
        await getMailer().send({ to: u.email, ...mail });
      }
    }
  }
  return n;
}

async function sendAlerts(d: District, f: Forecast, now: Date, demo: boolean) {
  const store = getStore(), mailer = getMailer();
  const subs = await store.query({ index: "GSI2", pk: `STATE#${d.state}#DIST#${d.code}` });
  const out = { sent: 0, skipped: 0 };
  const date = istDateString(now);

  for (const sub of subs) {
    if (sub.status !== "ACTIVE" || !sub.email) continue;
    let a;
    try { a = assess(f, sub.crop, now); } catch { continue; }
    if (RISK_ORDER[a.risk] < RISK_ORDER[cfg.alertMinRisk]) continue;

    // One alert per subscriber per day (not applied to demo runs).
    if (!demo && (await store.get(`SUB#${sub.id}`, `ALERT#${date}`))) { out.skipped++; continue; }

    const token = signToken({ sid: sub.id, purpose: "UNSUB" });
    const base = sub.apiBase ?? "";
    const mail = buildAlertMail({
      lang: sub.language, state: d.state, district: d.code, crop: sub.crop, a,
      advice: getAdvice(sub.crop, d.state, sub.language),
      unsubscribeUrl: `${base}/v1/unsubscribe?token=${token}`,
    });
    const r = await mailer.send({ to: sub.email, ...mail });
    if (r.sent) {
      out.sent++;
      if (!demo) await store.put({
        PK: `SUB#${sub.id}`, SK: `ALERT#${date}`, entityType: "ALERT",
        risk: a.risk, minTempC: a.minTempC, sentAt: now.toISOString(), ttl: Math.floor(now.getTime() / 1000) + 30 * DAY,
      });
    } else out.skipped++;
  }
  return out;
}

/** Compare logged predictions with what the weather model reported for the same hours. */
export async function verifyPredictions(now: Date): Promise<number> {
  const store = getStore();
  const pending = await store.query({ index: "GSI3", pk: "PRED#PENDING", limit: 400 });
  // Wait 2 h after the window closes so the model has settled on its values.
  const due = pending.filter((p: Item) => p.windowEndMs <= now.getTime() - 2 * HOUR);
  if (!due.length) return 0;

  const keys = [...new Set(due.map((p) => `${p.state}#${p.district}`))];
  const ds = keys.map((k) => { const [s, c] = k.split("#"); return findDistrict(s!, c!); }).filter(Boolean) as District[];
  const actual = await fetchMany(ds, now, { pastDays: 3 });
  let done = 0;

  for (const p of due) {
    const pk = p.PK as string, sk = p.SK as string;
    if (p.windowEndMs < now.getTime() - 3.5 * DAY * 1000) {
      await store.update(pk, sk, { status: "EXPIRED" }, ["GSI3PK", "GSI3SK"]); // too old to check
      continue;
    }
    const f = actual.get(`${p.state}#${p.district}`);
    if (!f) continue;
    const hours = f.hours.filter((h) => h.ms >= p.windowStartMs && h.ms < p.windowEndMs);
    if (hours.length < 20) continue;
    try {
      const a = assess({ ...f, hours, fetchedAt: new Date(p.windowStartMs).toISOString() }, p.crop, new Date(p.windowStartMs));
      const right = a.risk === p.predictedRisk;
      const err = Math.abs(a.minTempC - p.predictedMinC);
      await store.update(pk, sk, {
        verified: true, actualRisk: a.risk, actualMinC: a.minTempC, right, absErrC: err,
        verifiedAt: formatIst(now.getTime()), GSI3PK: "PRED#DONE", GSI3SK: now.toISOString(),
      });
      await store.add("STATS#TRACK", "TOTAL", { total: 1, right: right ? 1 : 0, absErrSum: err });
      done++;
    } catch { /* leave pending, try next run */ }
  }
  return done;
}
