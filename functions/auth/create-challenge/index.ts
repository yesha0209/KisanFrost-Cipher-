/**
 * Cognito Custom Auth — Create Auth Challenge Lambda
 * Generates a 6-digit OTP, sends via SES, stores hash in DynamoDB.
 * Rate limits: max 3 OTP requests per email per hour.
 */
import type { CreateAuthChallengeTriggerEvent } from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";

import {
  generateOtp,
  sha256,
  putItem,
  getItem,
  Keys,
  ttlFromDays,
} from "@kisanfrost/shared";

const logger = new Logger({ serviceName: "auth-create-challenge" });
const ses = new SESClient({ region: process.env.AWS_REGION ?? "ap-southeast-2" });
const FROM_EMAIL = process.env.FROM_EMAIL ?? "otp@kisanfrost.in";
const OTP_EXPIRY_MINUTES = 10;

export const handler = async (
  event: CreateAuthChallengeTriggerEvent
): Promise<CreateAuthChallengeTriggerEvent> => {
  const email = event.request.userAttributes.email;
  const emailHash = sha256(email);

  // ─── Rate limit check ────────────────────────────────────────────────────
  const attemptKey = Keys.otpAttempt(emailHash);
  const attempts = await getItem<{ count: number; windowStart: string }>(attemptKey);

  const now = Date.now();
  const windowMs = 60 * 60 * 1000; // 1 hour window

  if (attempts) {
    const windowAge = now - new Date(attempts.windowStart).getTime();
    if (windowAge < windowMs && attempts.count >= 3) {
      logger.warn("OTP rate limit exceeded", { emailHash });
      // Return empty challenge — Cognito will fail auth
      event.response.publicChallengeParameters = { rateLimited: "true" };
      event.response.privateChallengeParameters = { otp: "" };
      return event;
    }
  }

  // ─── Generate OTP ─────────────────────────────────────────────────────────
  const otp = generateOtp();
  const otpHash = sha256(otp); // store hash, not plaintext

  // ─── Store OTP with 10-minute TTL ─────────────────────────────────────────
  await putItem({
    ...attemptKey,
    entityType: "OTP_ATTEMPT",
    otpHash,
    emailHash,
    count: (attempts?.count ?? 0) + 1,
    windowStart: attempts?.windowStart ?? new Date().toISOString(),
    expiresAt: new Date(now + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString(),
    ttl: ttlFromDays(1),
  });

  // ─── Send OTP via SES ─────────────────────────────────────────────────────
  await ses.send(
    new SendEmailCommand({
      Source: FROM_EMAIL,
      Destination: { ToAddresses: [email] },
      Message: {
        Subject: { Data: `${otp} — Your KisanFrost login code` },
        Body: {
          Html: {
            Data: `
<div style="font-family:Arial,sans-serif;max-width:400px;margin:0 auto;padding:20px">
  <h2 style="color:#1a7f3c">🌾 KisanFrost Login</h2>
  <p>Your one-time login code is:</p>
  <div style="font-size:36px;font-weight:bold;letter-spacing:8px;color:#1a7f3c;padding:20px;background:#f0f8f0;border-radius:8px;text-align:center">${otp}</div>
  <p style="color:#666">This code expires in <strong>${OTP_EXPIRY_MINUTES} minutes</strong>.</p>
  <p style="color:#999;font-size:12px">If you did not request this, ignore this email.</p>
</div>`,
          },
          Text: { Data: `Your KisanFrost login code: ${otp}\nExpires in ${OTP_EXPIRY_MINUTES} minutes.` },
        },
      },
      ConfigurationSetName: process.env.SES_CONFIG_SET ?? "kisanfrost-emails",
    })
  );

  logger.info("OTP sent", { emailHash });

  event.response.publicChallengeParameters = { deliveryMedium: "EMAIL" };
  event.response.privateChallengeParameters = { otpHash };
  event.response.challengeMetadata = `OTP-${Date.now()}`;

  return event;
};
