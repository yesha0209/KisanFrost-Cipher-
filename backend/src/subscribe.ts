import { randomUUID } from "node:crypto";
import { findCrop, findDistrict, LANGS } from "../shared/catalog";
import { apiBase, cfg, created, EMAIL_RE, fail, log, parseJson, sha256, signToken, type Event, type Result } from "./common";
import { buildConfirmMail } from "./messages";
import { getMailer } from "./mailer";
import { getStore } from "./store";

const CONSENT_VERSION = "v1";
const str = (v: unknown) => (typeof v === "string" ? v : "");

/**
 * POST /v1/subscriptions
 * Body: { name, email, state, district, crop, language, consent: true }
 *
 * AUTO_CONFIRM=true  (default for the hackathon): the subscription is active at once.
 * AUTO_CONFIRM=false: we e-mail a confirmation link first (double opt-in).
 */
export const handler = async (e: Event): Promise<Result> => {
  const parsed = parseJson(e);
  if (!parsed.ok) return fail(400, "INVALID_JSON", "The request body must be a JSON object");
  const b = parsed.value;

  const name = str(b.name).trim();
  const email = str(b.email).trim().toLowerCase();
  const state = str(b.state).toUpperCase();
  const district = str(b.district).toUpperCase();
  const crop = str(b.crop).toLowerCase();
  const language = str(b.language) || "en";

  const problems: string[] = [];
  if (name.length < 2 || name.length > 100) problems.push("name must be 2 to 100 characters");
  if (!EMAIL_RE.test(email) || email.length > 254) problems.push("email is not valid");
  if (!findDistrict(state, district)) problems.push("state and district are not valid");
  if (!findCrop(crop)) problems.push("crop is not supported");
  if (!(LANGS as string[]).includes(language)) problems.push("language is not supported");
  if (b.consent !== true) problems.push("consent must be given to receive alerts");
  if (problems.length) return fail(400, "VALIDATION_ERROR", problems.join("; "));

  const store = getStore();
  const emailHash = sha256(email);
  const base = apiBase(e);

  // Same address again: never create a second profile, and reveal nothing extra.
  const [existing] = await store.query({ index: "GSI1", pk: `EMAIL#${emailHash}`, limit: 1 });
  if (existing?.status === "ACTIVE") return created({ status: "ACTIVE", emailConfigured: !!cfg.fromEmail }, 200);

  const id = existing?.id ?? randomUUID();
  const now = new Date().toISOString();
  const active = cfg.autoConfirm;

  await store.put({
    PK: `SUB#${id}`, SK: "PROFILE", entityType: "SUBSCRIBER",
    GSI1PK: `EMAIL#${emailHash}`, GSI1SK: "PROFILE",
    GSI2PK: `STATE#${state}#DIST#${district}`, GSI2SK: `CROP#${crop}#${id}`,
    id, name, email, emailHash, state, district, crop, language, apiBase: base,
    status: active ? "ACTIVE" : "PENDING",
    consentVersion: CONSENT_VERSION, consentAt: now, createdAt: now, updatedAt: now,
    // Unconfirmed sign-ups disappear after a day.
    ...(active ? {} : { ttl: Math.floor(Date.now() / 1000) + 86400 }),
  });

  if (!active) {
    const token = signToken({ sid: id, purpose: "CONFIRM" });
    const mail = buildConfirmMail({ lang: language, name, url: `${base}/v1/subscriptions/confirm?token=${token}` });
    const r = await getMailer().send({ to: email, ...mail });
    if (!r.sent) log("warn", "confirmation e-mail not sent", { reason: r.reason });
  }
  log("info", "subscription created", { id, state, district, crop, active });
  return created({ status: active ? "ACTIVE" : "PENDING", emailConfigured: !!cfg.fromEmail });
};
