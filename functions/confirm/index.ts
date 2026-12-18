/**
 * GET /v1/subscriptions/confirm?token=...
 * Activates a PENDING subscription. Single-use token.
 */

import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { SSMClient, GetParameterCommand } from "@aws-sdk/client-ssm";

import {
  verifyToken,
  getItem,
  updateItem,
  Keys,
  ttlFromDays,
  redirect,
  badRequest,
  serverError,
} from "@kisanfrost/shared";

const logger = new Logger({ serviceName: "confirm" });
const ssm = new SSMClient({ region: process.env.AWS_REGION ?? "ap-south-1" });

const FRONTEND_URL = process.env.FRONTEND_URL ?? "https://www.kisanfrost.in";

let hmacSecret: string | undefined;
async function ensureHmacSecret() {
  if (hmacSecret) return;
  const r = await ssm.send(
    new GetParameterCommand({
      Name: process.env.HMAC_SECRET_PARAM ?? "/kisanfrost/hmac-secret",
      WithDecryption: true,
    })
  );
  hmacSecret = r.Parameter?.Value ?? "";
  process.env.HMAC_SECRET = hmacSecret;
}

export const handler = async (event: APIGatewayProxyEventV2) => {
  const requestId = event.requestContext.requestId;

  try {
    await ensureHmacSecret();
    const token = event.queryStringParameters?.token;

    if (!token) {
      return redirect(`${FRONTEND_URL}/subscribe/error?code=MISSING_TOKEN`);
    }

    const payload = verifyToken(token);
    if (!payload || payload.purpose !== "CONFIRM") {
      return redirect(`${FRONTEND_URL}/subscribe/error?code=INVALID_TOKEN`);
    }

    // Fetch subscriber
    const sub = await getItem<{ status: string }>(
      Keys.subscriber(payload.subscriberId)
    );

    if (!sub) {
      return redirect(`${FRONTEND_URL}/subscribe/error?code=NOT_FOUND`);
    }

    if (sub.status === "ACTIVE") {
      // Already confirmed — idempotent
      return redirect(`${FRONTEND_URL}/subscribe/success?already=true`);
    }

    if (sub.status !== "PENDING") {
      return redirect(`${FRONTEND_URL}/subscribe/error?code=INVALID_STATUS`);
    }

    // Activate and remove the PENDING TTL
    const now = new Date().toISOString();
    await updateItem(
      Keys.subscriber(payload.subscriberId),
      "SET #status = :active, #updatedAt = :now REMOVE #ttl",
      { "#status": "status", "#updatedAt": "updatedAt", "#ttl": "ttl" },
      { ":active": "ACTIVE", ":now": now }
    );

    logger.info("Subscription confirmed", { subscriberId: payload.subscriberId });

    return redirect(`${FRONTEND_URL}/subscribe/success`);
  } catch (error) {
    logger.error("Confirm failed", { error });
    return redirect(`${FRONTEND_URL}/subscribe/error?code=SERVER_ERROR`);
  }
};
