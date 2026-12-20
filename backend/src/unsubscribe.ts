import { cfg, redirect, verifyToken, type Event, type Result } from "./common";
import { getStore } from "./store";

/**
 * GET /v1/unsubscribe?token=  (link at the bottom of every alert)
 * Stops alerts and deletes the stored name and e-mail address.
 */
export const handler = async (e: Event): Promise<Result> => {
  const to = (path: string) => redirect(`${cfg.frontendUrl}/#/subscribe/${path}`);
  const token = e.queryStringParameters?.token;
  const p = token ? verifyToken<{ sid: string; purpose: string }>(token) : null;
  if (!p || p.purpose !== "UNSUB") return to("error?code=INVALID_TOKEN");

  const store = getStore();
  const sub = await store.get(`SUB#${p.sid}`, "PROFILE");
  if (!sub) return to("unsubscribed"); // already gone: same outcome for the reader

  await store.update(
    `SUB#${p.sid}`, "PROFILE",
    { status: "UNSUBSCRIBED", updatedAt: new Date().toISOString() },
    ["email", "name", "emailHash", "GSI1PK", "GSI1SK", "GSI2PK", "GSI2SK"],
  );
  return to("unsubscribed");
};
