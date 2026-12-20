import { cfg, redirect, verifyToken, type Event, type Result } from "./common";
import { getStore } from "./store";

const DAY = 86400;

/** GET /v1/subscriptions/confirm?token=  (link from the confirmation e-mail) */
export const handler = async (e: Event): Promise<Result> => {
  const to = (path: string) => redirect(`${cfg.frontendUrl}/#/subscribe/${path}`);
  const token = e.queryStringParameters?.token;
  if (!token) return to("error?code=MISSING_TOKEN");

  const p = verifyToken<{ sid: string; purpose: string }>(token, DAY);
  if (!p || p.purpose !== "CONFIRM") return to("error?code=INVALID_TOKEN");

  const store = getStore();
  const sub = await store.get(`SUB#${p.sid}`, "PROFILE");
  if (!sub) return to("error?code=NOT_FOUND");
  if (sub.status === "ACTIVE") return to("success");
  if (sub.status !== "PENDING") return to("error?code=INVALID_STATUS");

  await store.update(`SUB#${p.sid}`, "PROFILE", { status: "ACTIVE", updatedAt: new Date().toISOString() }, ["ttl"]);
  return to("success");
};
