/**
 * Cognito Custom Auth — Verify Auth Challenge Lambda
 * Validates the OTP. Uses timing-safe comparison on the hash.
 */
import type { VerifyAuthChallengeResponseTriggerEvent } from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { timingSafeEqual } from "crypto";
import { sha256, getItem, updateItem, Keys } from "@kisanfrost/shared";

const logger = new Logger({ serviceName: "auth-verify-challenge" });

export const handler = async (
  event: VerifyAuthChallengeResponseTriggerEvent
): Promise<VerifyAuthChallengeResponseTriggerEvent> => {
  const submittedOtp = event.request.challengeAnswer;
  const storedOtpHash = event.request.privateChallengeParameters.otpHash;
  const email = event.request.userAttributes.email;
  const emailHash = sha256(email);

  // ─── Check OTP not expired ───────────────────────────────────────────────
  const attemptRecord = await getItem<{ expiresAt: string; otpHash: string }>(
    Keys.otpAttempt(emailHash)
  );

  if (!attemptRecord || new Date(attemptRecord.expiresAt) < new Date()) {
    logger.warn("OTP expired or not found", { emailHash });
    event.response.answerCorrect = false;
    return event;
  }

  // ─── Timing-safe hash comparison ─────────────────────────────────────────
  const submittedHash = sha256(submittedOtp);
  let correct = false;

  try {
    const a = Buffer.from(submittedHash, "hex");
    const b = Buffer.from(storedOtpHash, "hex");
    correct = a.length === b.length && timingSafeEqual(a, b);
  } catch {
    correct = false;
  }

  if (correct) {
    // Invalidate OTP immediately (single use)
    await updateItem(
      Keys.otpAttempt(emailHash),
      "SET #used = :true, #otpHash = :empty",
      { "#used": "used", "#otpHash": "otpHash" },
      { ":true": true, ":empty": "" }
    );
    logger.info("OTP verified successfully", { emailHash });
  } else {
    logger.warn("Incorrect OTP", { emailHash });
  }

  event.response.answerCorrect = correct;
  return event;
};
