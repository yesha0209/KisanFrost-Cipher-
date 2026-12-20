/**
 * Local API for development: same Lambda handlers, in-memory database, mails printed
 * to /_dev/outbox. No AWS account needed.
 *
 *   npm run local                 forecasts are SYNTHETIC (clearly fake) so it works offline
 *   LIVE_WEATHER=1 npm run local  uses the real Open-Meteo API
 */
import http from "node:http";
import { setMailer, MemoryMailer } from "../src/mailer";
import { runPipeline as pipeline } from "../src/pipeline";

process.env.STORE = "memory";
process.env.HMAC_SECRET ??= "local-development-secret-not-for-production";
process.env.FRONTEND_URL ??= "http://localhost:5173";
process.env.FROM_EMAIL ??= "alerts@local.test";
if (!process.env.LIVE_WEATHER) process.env.WEATHER_MODE = "synthetic";

const mailer = new MemoryMailer();
setMailer(mailer);

const [health, metadata, risk, lens, record, subscribe, confirm, unsubscribe, account] = await Promise.all([
  import("../src/health"), import("../src/metadata"), import("../src/risk"), import("../src/lens"),
  import("../src/record"), import("../src/subscribe"), import("../src/confirm"), import("../src/unsubscribe"), import("../src/account"),
]);

type H = (e: any) => Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const routes: [string, RegExp, H][] = [
  ["GET", /^\/v1\/health$/, health.handler as H],
  ["GET", /^\/v1\/metadata\/(states|districts|crops)$/, metadata.handler as H],
  ["GET", /^\/v1\/risk$/, risk.handler as H],
  ["GET", /^\/v1\/lens$/, lens.handler as H],
  ["GET", /^\/v1\/track-record$/, record.handler as H],
  ["POST", /^\/v1\/subscriptions$/, subscribe.handler as H],
  ["GET", /^\/v1\/subscriptions\/confirm$/, confirm.handler as H],
  ["GET", /^\/v1\/unsubscribe$/, unsubscribe.handler as H],
  ...(["POST", "GET", "PUT", "DELETE"] as const).map((m) => [m, /^\/v1\/(auth\/(signup|login)|me|crops(\/[\w-]+)?|notifications(\/read)?|overview|forecast|reports|assistant)$/, account.handler as H] as [string, RegExp, H]),
];

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type,Authorization", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS" };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
  if (req.method === "OPTIONS") { res.writeHead(204, CORS).end(); return; }

  // Developer helpers (not part of the AWS deployment).
  if (url.pathname === "/_dev/outbox") { res.writeHead(200, { ...CORS, "Content-Type": "application/json" }).end(JSON.stringify(mailer.outbox, null, 2)); return; }
  if (url.pathname === "/_dev/pipeline") {
    const low = Number(url.searchParams.get("low") ?? "-1");
    const out = await pipeline({ demoMinTempC: low, district: url.searchParams.get("district") ?? undefined });
    res.writeHead(200, { ...CORS, "Content-Type": "application/json" }).end(JSON.stringify(out)); return;
  }

  const route = routes.find(([m, re]) => m === req.method && re.test(url.pathname));
  if (!route) { res.writeHead(404, { ...CORS, "Content-Type": "application/json" }).end(JSON.stringify({ error: { code: "NOT_FOUND", message: "No such route" } })); return; }

  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const event = {
    rawPath: url.pathname,
    queryStringParameters: Object.fromEntries(url.searchParams),
    headers: Object.fromEntries(Object.entries(req.headers).map(([k, v]) => [k, Array.isArray(v) ? v.join(",") : v])),
    body: Buffer.concat(chunks).toString("utf8"), isBase64Encoded: false,
    requestContext: { domainName: req.headers.host, stage: "$default", http: { method: req.method, sourceIp: "127.0.0.1" } },
  };
  const out = await route[2](event);
  res.writeHead(out.statusCode ?? 200, { ...CORS, ...(out.headers ?? {}) }).end(out.body ?? "");
});

const port = Number(process.env.PORT ?? 8787);
server.listen(port, async () => {
  // Fill the map with a first set of snapshots, like the first scheduled run would.
  const s = await pipeline({}, new Date());
  console.log(`KisanFrost local API on http://localhost:${port}  (weather: ${process.env.WEATHER_MODE ?? "live"})`);
  console.log("  seeded:", JSON.stringify(s));
  console.log("  mails:  http://localhost:%d/_dev/outbox   demo alert run: /_dev/pipeline?low=-1", port);
});
