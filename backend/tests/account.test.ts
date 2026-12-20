import { beforeEach, describe, expect, it } from "vitest";
import { MemoryStore, setStore } from "../src/store";
import { MemoryMailer, setMailer } from "../src/mailer";
import { handler } from "../src/account";
import { runPipeline } from "../src/pipeline";

let store: MemoryStore, mail: MemoryMailer;
const call = async (method: string, path: string, body?: unknown, token?: string, q: Record<string, string> = {}) => {
  const r: any = await handler({ // eslint-disable-line @typescript-eslint/no-explicit-any
    rawPath: path, queryStringParameters: q, body: body ? JSON.stringify(body) : undefined,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    requestContext: { http: { method } as never, domainName: "api.test", stage: "$default" },
  });
  return { status: r.statusCode as number, json: JSON.parse(r.body) };
};
const SIGNUP = { fullName: "Harpreet Singh", email: "H@Example.com", mobile: "9876543210", password: "correct horse", state: "Punjab", district: "Ludhiana", village: "Sahnewal" };

beforeEach(() => {
  process.env.HMAC_SECRET = "test-secret-test-secret-test-secret";
  process.env.WEATHER_MODE = "synthetic";
  process.env.FROM_EMAIL = "alerts@kisanfrost.test";
  store = new MemoryStore(); mail = new MemoryMailer();
  setStore(store); setMailer(mail);
});

describe("accounts", () => {
  it("signs up, never stores or returns the password, and blocks a duplicate email", async () => {
    const r = await call("POST", "/v1/auth/signup", SIGNUP);
    expect(r.status).toBe(200);
    expect(r.json.data.user.email).toBe("h@example.com");
    expect(r.json.data.user.district.name).toBe("Ludhiana");
    expect(JSON.stringify(r.json)).not.toContain("correct horse");
    const stored = JSON.stringify([...store.items.values()]);
    expect(stored).not.toContain("correct horse");
    expect((await call("POST", "/v1/auth/signup", SIGNUP)).status).toBe(409);
  });
  it("validates input", async () => {
    const r = await call("POST", "/v1/auth/signup", { ...SIGNUP, password: "short", district: "Nowhere" });
    expect(r.status).toBe(400);
    expect(r.json.error.message).toMatch(/Password/);
  });
  it("logs in, rejects wrong passwords and locks after repeated failures", async () => {
    await call("POST", "/v1/auth/signup", SIGNUP);
    expect((await call("POST", "/v1/auth/login", { email: "h@example.com", password: "correct horse" })).json.data.token).toBeTruthy();
    expect((await call("POST", "/v1/auth/login", { email: "h@example.com", password: "nope nope" })).status).toBe(401);
    for (let i = 0; i < 8; i++) await call("POST", "/v1/auth/login", { email: "h@example.com", password: "bad bad bad" });
    expect((await call("POST", "/v1/auth/login", { email: "h@example.com", password: "correct horse" })).status).toBe(429);
  });
  it("needs a valid token", async () => {
    expect((await call("GET", "/v1/me")).status).toBe(401);
    expect((await call("GET", "/v1/me", undefined, "abc.def")).status).toBe(401);
  });
  it("updates the profile and settings", async () => {
    const t = (await call("POST", "/v1/auth/signup", SIGNUP)).json.data.token;
    const r = await call("PUT", "/v1/me", { village: "Doraha", district: "Patiala", settings: { frostThreshold: "4°C", tempUnit: "F", emailAlerts: true } }, t);
    expect(r.json.data.district.name).toBe("Patiala");
    expect(r.json.data.settings).toMatchObject({ frostThreshold: "4°C", tempUnit: "F", emailAlerts: true });
    expect((await call("PUT", "/v1/me", { district: "Atlantis" }, t)).status).toBe(400);
  });
  it("only lets a user see their own crops", async () => {
    const a = (await call("POST", "/v1/auth/signup", SIGNUP)).json.data.token;
    const b = (await call("POST", "/v1/auth/signup", { ...SIGNUP, email: "b@example.com" })).json.data.token;
    const c = await call("POST", "/v1/crops", { name: "Wheat", stage: "Vegetative", sownDate: "2026-11-02" }, a);
    expect(c.status).toBe(200);
    expect((await call("GET", "/v1/crops", undefined, b)).json.data).toHaveLength(0);
    await call("DELETE", `/v1/crops/${c.json.data.id}`, undefined, b);
    expect((await call("GET", "/v1/crops", undefined, a)).json.data).toHaveLength(1);
    expect((await call("PUT", `/v1/crops/${c.json.data.id}`, { name: "Wheat", stage: "Flowering", sownDate: "2026-11-02" }, a)).json.data.stage).toBe("Flowering");
    expect((await call("POST", "/v1/crops", { name: "Wheat", stage: "Nonsense", sownDate: "2026-11-02" }, a)).status).toBe(400);
  });
  it("gives an overview with a risk per crop, and a forecast with 7 days ahead", async () => {
    const t = (await call("POST", "/v1/auth/signup", SIGNUP)).json.data.token;
    await call("POST", "/v1/crops", { name: "Wheat", stage: "Vegetative", sownDate: "2026-11-02" }, t);
    await new Promise((r) => setTimeout(r, 5));
    await call("POST", "/v1/crops", { name: "Saffron", stage: "Sown", sownDate: "2026-11-02" }, t);
    const o = (await call("GET", "/v1/overview", undefined, t)).json.data;
    expect(o.unread).toBe(1);
    expect(o.crops[0].outlook.risk).toMatch(/LOW|MEDIUM|HIGH/);
    expect(o.crops[1].outlook).toBeNull(); // unknown crop: no guess
    expect(o.daily.filter((d: any) => !d.past).length).toBeGreaterThanOrEqual(5); // eslint-disable-line @typescript-eslint/no-explicit-any
    const f = await call("GET", "/v1/forecast", undefined, undefined, { state: "PB", district: "LDH", crops: "wheat" });
    expect(f.status).toBe(200);
    expect((await call("GET", "/v1/forecast", undefined, undefined, { state: "PB", district: "XXX" })).status).toBe(404);
  });
  it("reports past nights and answers assistant questions from real data", async () => {
    const t = (await call("POST", "/v1/auth/signup", SIGNUP)).json.data.token;
    const r = (await call("GET", "/v1/reports", undefined, t)).json.data;
    expect(r.records.length).toBeGreaterThan(3);
    expect(r.note).toMatch(/not readings from your field/);
    const a = (await call("POST", "/v1/assistant", { message: "Should I irrigate tonight?", lang: "en" }, t)).json.data;
    expect(a.reply).toMatch(/Ludhiana/);
    expect(a.basedOn.crop).toBe("wheat");
    expect((await call("POST", "/v1/assistant", { message: "" }, t)).status).toBe(400);
  });
  it("notifications: pipeline adds one per crop per day, and read marks work", async () => {
    const t = (await call("POST", "/v1/auth/signup", SIGNUP)).json.data.token;
    await call("POST", "/v1/crops", { name: "Wheat", stage: "Vegetative", sownDate: "2026-11-02" }, t);
    await call("PUT", "/v1/me", { settings: { emailAlerts: true } }, t);
    const now = new Date("2026-12-20T12:00:00Z");
    await runPipeline({ demoMinTempC: -1, district: "PB#LDH" }, now);
    await runPipeline({ demoMinTempC: -1, district: "PB#LDH" }, new Date(now.getTime() + 1000));
    const n = (await call("GET", "/v1/notifications", undefined, t)).json.data;
    expect(n.some((x: any) => /frost risk/i.test(x.title) && x.unread)).toBe(true); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(mail.outbox.length).toBeGreaterThan(0);
    await call("POST", "/v1/notifications/read", { all: true }, t);
    expect((await call("GET", "/v1/notifications", undefined, t)).json.data.every((x: any) => !x.unread)).toBe(true); // eslint-disable-line @typescript-eslint/no-explicit-any
  });
  it("deletes the account and all its data", async () => {
    const t = (await call("POST", "/v1/auth/signup", SIGNUP)).json.data.token;
    await call("POST", "/v1/crops", { name: "Wheat", stage: "Sown", sownDate: "2026-11-02" }, t);
    expect((await call("DELETE", "/v1/me", undefined, t)).status).toBe(200);
    expect((await call("GET", "/v1/me", undefined, t)).status).toBe(401);
    expect([...store.items.values()].some((i) => String(i.PK).startsWith("USER#"))).toBe(false);
  });
});
