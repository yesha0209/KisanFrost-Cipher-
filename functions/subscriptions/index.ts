/**
 * POST /v1/subscriptions
 * - Validates input with Zod (strict — rejects unknown fields)
 * - Requires consent === true
 * - Stores consent text version, timestamp, hashed IP
 * - Creates PENDING subscription
 * - Sends double opt-in email via SES
 * - Idempotent: same email + village + crop = no duplicate
 */

import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { Tracer } from "@aws-lambda-powertools/tracer";
import { Metrics, MetricUnit } from "@aws-lambda-powertools/metrics";
import { randomUUID } from "crypto";
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import { SSMClient, GetParameterCommand } from "@aws-sdk/client-ssm";

import {
  SubscribeBodySchema,
  sha256,
  hashIp,
  generateToken,
  encryptField,
  putItem,
  getItem,
  Keys,
  GsiKeys,
  ttlFromDays,
  accepted,
  badRequest,
  conflict,
  serverError,
} from "@kisanfrost/shared";

const logger = new Logger({ serviceName: "subscriptions" });
const tracer = new Tracer({ serviceName: "subscriptions" });
const metrics = new Metrics({ namespace: "KisanFrost", serviceName: "subscriptions" });

const REGION = process.env.AWS_REGION ?? "ap-south-1";
const ses = new SESClient({ region: REGION });
const ssm = new SSMClient({ region: REGION });

const CONSENT_VERSION = "v1.0-2024";
const FRONTEND_URL = process.env.FRONTEND_URL ?? "https://www.kisanfrost.in";
const API_URL = process.env.API_URL ?? "https://api.kisanfrost.in";
const FROM_EMAIL = process.env.FROM_EMAIL ?? "alerts@kisanfrost.in";

// Cache HMAC secret from SSM across warm invocations
let hmacSecret: string | undefined;

async function getHmacSecret(): Promise<string> {
  if (hmacSecret) return hmacSecret;
  const result = await ssm.send(
    new GetParameterCommand({
      Name: process.env.HMAC_SECRET_PARAM ?? "/kisanfrost/hmac-secret",
      WithDecryption: true,
    })
  );
  hmacSecret = result.Parameter?.Value ?? "";
  process.env.HMAC_SECRET = hmacSecret;
  return hmacSecret;
}

export const handler = async (event: APIGatewayProxyEventV2) => {
  const requestId = event.requestContext.requestId;
  logger.appendKeys({ requestId });

  try {
    await getHmacSecret();

    // ─── Parse and validate body ────────────────────────────────────────────
    let body: unknown;
    try {
      body = JSON.parse(event.body ?? "{}");
    } catch {
      return badRequest("Invalid JSON body", requestId);
    }

    const parsed = SubscribeBodySchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.errors
        .map((e) => `${e.path.join(".")}: ${e.message}`)
        .join("; ");
      return badRequest(message, requestId);
    }

    const { name, email, state, district, village, crop, language } = parsed.data;

    // ─── Idempotency check via GSI1 (email hash) ───────────────────────────
    const emailHash = sha256(email);
    const existing = await getItem<{ PK: string; status: string }>(
      { PK: `EMAIL#${emailHash}`, SK: "PROFILE" }
    );

    if (existing && existing.status !== "ERASED") {
      // Return 202 so we don't leak whether the email exists (account enumeration)
      logger.info("Duplicate subscription attempt", { emailHash });
      metrics.addMetric("DuplicateSubscription", MetricUnit.Count, 1);
      return accepted("check_email_to_confirm", requestId);
    }

    // ─── Create subscriber record ──────────────────────────────────────────
    const id = randomUUID();
    const now = new Date().toISOString();
    const ip = event.requestContext.http.sourceIp ?? "unknown";
    const ipHash = hashIp(ip);

    // Encrypt PII fields with KMS
    const [encName, encEmail] = await Promise.all([
      encryptField(name),
      encryptField(email),
    ]);

    const subscriberItem = {
      ...Keys.subscriber(id),
      ...GsiKeys.subscriberByEmail(emailHash),
      ...GsiKeys.subscriberByLocationCrop(state, district, crop),
      entityType: "SUBSCRIBER",
      id,
      name: encName,
      email: encEmail,
      emailHash,
      state,
      district,
      village,
      crop,
      language,
      status: "PENDING",
      createdAt: now,
      updatedAt: now,
      consentVersion: CONSENT_VERSION,
      consentTimestamp: now,
      consentIpHash: ipHash,
      ttl: ttlFromDays(1), // PENDING expires in 24h if not confirmed
    };

    // Store consent separately for audit
    const consentItem = {
      ...Keys.consent(id, now),
      entityType: "CONSENT",
      subscriberId: id,
      consentVersion: CONSENT_VERSION,
      consentTimestamp: now,
      ipHash,
      crop,
      state,
      language,
    };

    await Promise.all([
      putItem(subscriberItem),
      putItem(consentItem),
    ]);

    // ─── Send double opt-in email ──────────────────────────────────────────
    const token = generateToken({
      subscriberId: id,
      purpose: "CONFIRM",
      issuedAt: Math.floor(Date.now() / 1000),
    });

    const confirmUrl = `${API_URL}/v1/subscriptions/confirm?token=${token}`;
    const unsubUrl = `${API_URL}/v1/unsubscribe?token=${generateToken({
      subscriberId: id,
      purpose: "UNSUBSCRIBE",
      issuedAt: Math.floor(Date.now() / 1000),
    })}`;

    await ses.send(
      new SendEmailCommand({
        Source: FROM_EMAIL,
        Destination: { ToAddresses: [email] },
        Message: {
          Subject: {
            Data: "Confirm your KisanFrost subscription | अपनी KisanFrost सदस्यता की पुष्टि करें",
          },
          Body: {
            Html: {
              Data: buildConfirmationEmail(name, confirmUrl, unsubUrl, crop, state, language),
            },
            Text: {
              Data: `Please confirm your KisanFrost subscription by visiting: ${confirmUrl}\n\nThis link expires in 24 hours.\n\nTo unsubscribe: ${unsubUrl}`,
            },
          },
        },
        ConfigurationSetName: process.env.SES_CONFIG_SET ?? "kisanfrost-emails",
      })
    );

    logger.info("Subscription created, confirmation email sent", {
      subscriberId: id,
      state,
      crop,
      language,
    });

    metrics.addMetric("SubscriptionCreated", MetricUnit.Count, 1);

    return accepted("check_email_to_confirm", requestId);
  } catch (error) {
    logger.error("Subscription creation failed", { error });
    metrics.addMetric("SubscriptionError", MetricUnit.Count, 1);
    return serverError(requestId);
  } finally {
    metrics.publishStoredMetrics();
  }
};

function buildConfirmationEmail(
  name: string,
  confirmUrl: string,
  unsubUrl: string,
  crop: string,
  state: string,
  language: string
): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Confirm KisanFrost Subscription</title></head>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
  <div style="background: #1a7f3c; padding: 20px; border-radius: 8px 8px 0 0;">
    <h1 style="color: white; margin: 0;">🌾 KisanFrost</h1>
    <p style="color: #a8d5b5; margin: 5px 0 0;">Winter Crop Protection Advisory</p>
  </div>
  <div style="background: #f9f9f9; padding: 24px; border: 1px solid #ddd;">
    <p>Dear ${name},</p>
    <p>Thank you for subscribing to <strong>KisanFrost</strong> frost and cold-wave alerts for <strong>${crop}</strong> in <strong>${state}</strong>.</p>
    <p>Please confirm your subscription by clicking the button below:</p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="${confirmUrl}" style="background: #1a7f3c; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: bold;">
        ✅ Confirm Subscription
      </a>
    </div>
    <p style="font-size: 14px; color: #666;">This link expires in <strong>24 hours</strong>.</p>
    <p style="font-size: 13px; color: #888;">Language preference: <strong>${language.toUpperCase()}</strong></p>
    <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
    <p style="font-size: 12px; color: #999;">
      If you did not request this, you can safely ignore this email.
      <br>To unsubscribe: <a href="${unsubUrl}" style="color: #666;">click here</a>
    </p>
    <p style="font-size: 11px; color: #aaa;">
      ⚠️ KisanFrost provides advisory information only. Always consult your local KVK for critical decisions.
    </p>
  </div>
</body>
</html>`;
}
