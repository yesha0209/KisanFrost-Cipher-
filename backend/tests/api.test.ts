import { beforeEach, describe, expect, it } from "vitest";
import { MemoryStore, setStore } from "../src/store";
import { MemoryMailer, setMailer } from "../src/mailer";
import { handler as subscribe } from "../src/subscribe";
import { handler as confirm } from "../src/confirm";
import { handler as unsubscribe } from "../src/unsubscribe";
import { handler as risk } from "../src/risk";
import { handler as lens } from "../src/lens";
import { handler as record } from "../src/record";
import { handler as metadata } from "../src/metadata";
import { runPipeline as pipeline, verifyPredictions } from "../src/pipeline";
import { signToken } from "../src/common";
import { syntheticForecast } from "../shared/weather";
import { findDistrict } from "../shared/catalog";

let store: MemoryStore, mail: MemoryMailer;
const ev = (rawPath: string, q: Record<string, string> = {}, body?: unknown) => ({
  rawPath, queryStringParameters: q, body: body ? JSON.stringify(body) : undefined,
  requestContext: { domainName: "api.test", stage: "$default" },
});
const json = (r: any) => JSON.parse(r.body); // eslint-disable-line @typescript-eslint/no-explicit-any
const GOOD = { name: "Gurpreet", email: "g@example.com", state: "PB", district: "LDH", crop: "wheat", language: "hi", consent: true };

beforeEach(() => {
  process.env.HMAC_SECRET = "test-secret-test-secret-test-secret";
  process.env.WEATHER_MODE = "synthetic";
  process.env.FROM_EMAIL = "alerts@kisanfrost.test";
  process.env.AUTO_CONFIRM = "true";
  process.env.FRONTEND_URL = "https://app.test/";
  store = new MemoryStore(); mail = new MemoryMailer();
  setStore(store); setMailer(mail);
});

describe("GET /v1/risk", () => {
  it("returns an assessment with a 48 hour series and sample-labelled advice", async () => {
    const r = await risk(ev("/v1/risk", { state: "PB", district: "LDH", crop: "wheat", lang: "hi" }));
    expect((r as any).statusCode).toBe(200);
    const d = json(r).data;
    expect(["LOW", "MEDIUM", "HIGH"]).toContain(d.risk);
    expect(d.hourly).toHaveLength(48);
    expect(d.districtName).toBe("Ludhiana");
    expect(d.advice.reviewStatus).toBe("SAMPLE");
    expect(d.thresholdsStatus).toBe("SAMPLE");
  });
  it("serves the second call from the cache", async () => {
    await risk(ev("/v1/risk", { state: "PB", district: "LDH", crop: "wheat" }));
    expect(json(await risk(ev("/v1/risk", { state: "PB", district: "LDH", crop: "wheat" }))).data.cache).toBe("hit");
  });
  it("validates input", async () => {
    expect((await risk(ev("/v1/risk", {})) as any).statusCode).toBe(400);
    expect((await risk(ev("/v1/risk", { state: "PB", district: "ZZZ", crop: "wheat" })) as any).statusCode).toBe(404);
    expect((await risk(ev("/v1/risk", { state: "PB", district: "LDH", crop: "banana" })) as any).statusCode).toBe(400);
  });
});

describe("metadata", () => {
  it("lists states, districts and crops", async () => {
    expect(json(await metadata(ev("/v1/metadata/states"))).data).toHaveLength(36);
    expect(json(await metadata(ev("/v1/metadata/districts", { state: "PB" }))).data.length).toBeGreaterThan(2);
    expect(json(await metadata(ev("/v1/metadata/crops", { state: "PB" }))).data.length).toBeGreaterThan(0);
    expect((await metadata(ev("/v1/metadata/districts", { state: "XX" })) as any).statusCode).toBe(400);
  });
});

describe("subscriptions", () => {
  it("activates immediately in AUTO_CONFIRM mode", async () => {
    const r = await subscribe(ev("/v1/subscriptions", {}, GOOD));
    expect((r as any).statusCode).toBe(202);
    expect(json(r).data.status).toBe("ACTIVE");
  });
  it("rejects bad input with a clear message", async () => {
    const r = await subscribe(ev("/v1/subscriptions", {}, { ...GOOD, email: "nope", consent: false }));
    expect((r as any).statusCode).toBe(400);
    expect(json(r).error.message).toMatch(/email/);
    expect(json(r).error.message).toMatch(/consent/);
  });
  it("does not create a second profile for the same e-mail", async () => {
    await subscribe(ev("/v1/subscriptions", {}, GOOD));
    const r = await subscribe(ev("/v1/subscriptions", {}, { ...GOOD, crop: "mustard" }));
    expect(json(r).data.status).toBe("ACTIVE");
    expect([...store.items.values()].filter((i) => i.entityType === "SUBSCRIBER")).toHaveLength(1);
  });
  it("double opt-in: sends a link, then confirm activates", async () => {
    process.env.AUTO_CONFIRM = "false";
    expect(json(await subscribe(ev("/v1/subscriptions", {}, GOOD))).data.status).toBe("PENDING");
    expect(mail.outbox).toHaveLength(1);
    const token = /token=([^\s]+)/.exec(mail.outbox[0]!.text)![1]!;
    const r = await confirm(ev("/v1/subscriptions/confirm", { token })) as any;
    expect(r.statusCode).toBe(302);
    expect(r.headers.Location).toBe("https://app.test/#/subscribe/success");
    const sub = [...store.items.values()].find((i) => i.entityType === "SUBSCRIBER")!;
    expect(sub.status).toBe("ACTIVE");
    expect(sub.ttl).toBeUndefined();
  });
  it("rejects forged or wrong-purpose tokens", async () => {
    const bad = (await confirm(ev("/x", { token: "abc.def" })) as any).headers.Location;
    expect(bad).toContain("error");
    const wrong = signToken({ sid: "x", purpose: "UNSUB" });
    expect((await confirm(ev("/x", { token: wrong })) as any).headers.Location).toContain("INVALID_TOKEN");
  });
  it("unsubscribe stops alerts and erases name and e-mail", async () => {
    await subscribe(ev("/v1/subscriptions", {}, GOOD));
    const sub = [...store.items.values()].find((i) => i.entityType === "SUBSCRIBER")!;
    const r = await unsubscribe(ev("/v1/unsubscribe", { token: signToken({ sid: sub.id, purpose: "UNSUB" }) })) as any;
    expect(r.headers.Location).toContain("unsubscribed");
    const after = [...store.items.values()].find((i) => i.entityType === "SUBSCRIBER")!;
    expect(after.status).toBe("UNSUBSCRIBED");
    expect(after.email).toBeUndefined();
    expect(after.name).toBeUndefined();
    expect(after.GSI2PK).toBeUndefined();
  });
});

describe("pipeline", () => {
  it("demo run e-mails an active subscriber in their language and writes nothing else", async () => {
    await subscribe(ev("/v1/subscriptions", {}, GOOD));
    const s = await pipeline({ demoMinTempC: -1, district: "PB#LDH" });
    expect(s.alertsSent).toBe(1);
    expect(s.snapshots).toBe(0);
    expect(mail.outbox[0]!.subject).toContain("किसानफ्रॉस्ट");
    expect(mail.outbox[0]!.text).toContain("/v1/unsubscribe?token=");
    expect(mail.outbox[0]!.text).toContain("KVK");
  });
  it("sends at most one alert per subscriber per day", async () => {
    await subscribe(ev("/v1/subscriptions", {}, { ...GOOD, language: "en" }));
    const now = new Date("2026-12-19T19:00:00+05:30"); // synthetic Ludhiana low is about 2.5 C: MEDIUM for wheat
    const first = await pipeline({ district: "PB#LDH", forceEvening: true }, now);
    expect(first.alertsSent).toBe(1);
    const second = await pipeline({ district: "PB#LDH", forceEvening: true }, now);
    expect(second.alertsSent).toBe(0);
    expect(second.alertsSkipped).toBe(1);
    expect(mail.outbox).toHaveLength(1);
    expect(mail.outbox[0]!.subject).toMatch(/medium|high/);
  });
  it("does not alert outside the evening window", async () => {
    await subscribe(ev("/v1/subscriptions", {}, GOOD));
    const s = await pipeline({ district: "PB#LDH" }, new Date("2026-12-19T09:00:00+05:30"));
    expect(s.evening).toBe(false);
    expect(s.alertsSent).toBe(0);
  });
  it("logs predictions, then verifies them and updates the track record", async () => {
    process.env.WEATHER_MODE = "synthetic";
    const evening = new Date("2026-12-19T19:00:00+05:30");
    const run1 = await pipeline({ district: "PB#LDH", forceEvening: true }, evening);
    expect(run1.snapshots).toBe(1);
    expect(run1.predictions).toBe(6); // one per crop
    // run again the same evening: conditional write prevents duplicates
    expect((await pipeline({ district: "PB#LDH", forceEvening: true }, evening)).predictions).toBe(0);

    const before = json(await record(ev("/v1/track-record"))).data;
    expect(before.total).toBe(0);

    const next = new Date("2026-12-20T23:00:00+05:30"); // window closed > 2 h ago
    const n = await verifyPredictions(next);
    expect(n).toBe(6);
    const after = json(await record(ev("/v1/track-record"))).data;
    expect(after.total).toBe(6);
    expect(after.right).toBeGreaterThanOrEqual(0);
    expect(after.recent.length).toBe(6);
    expect(after.meanAbsErrorC).not.toBeNull();
  });
});

describe("GET /v1/lens", () => {
  it("returns grey dots before the first run and coloured dots after", async () => {
    const empty = json(await lens(ev("/v1/lens", { crop: "wheat" }))).data;
    expect(empty.coverage.withData).toBe(0);
    await pipeline({});
    const full = json(await lens(ev("/v1/lens", { crop: "wheat" }))).data;
    expect(full.coverage.withData).toBe(full.coverage.total);
    expect(new Set(full.districts.map((d: any) => d.risk)).size).toBeGreaterThan(1); // eslint-disable-line @typescript-eslint/no-explicit-any
  });
});
