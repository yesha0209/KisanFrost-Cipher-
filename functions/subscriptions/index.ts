/**
 * POST /v1/subscriptions
 * Self-contained Lambda — no workspace imports.
 */
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { createHash, createHmac, randomBytes, randomUUID } from "crypto";
import { z } from "zod";

const REGION = process.env.AWS_REGION ?? "ap-southeast-2";
const TABLE = process.env.DYNAMODB_TABLE ?? "kisanfrost-dev";
const FRONTEND_URL = process.env.FRONTEND_URL ?? "http://localhost:5173";
const API_URL = process.env.API_URL ?? "";
const HMAC_SECRET = process.env.HMAC_SECRET ?? "kisanfrost-dev-secret-change-in-prod";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }), {
  marshallOptions: { removeUndefinedValues: true },
});

const CORS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
};

const CONSENT_VERSION = "v1.0-2024";

const SubscribeSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(254).toLowerCase(),
  state: z.string().min(2).max(50),
  district: z.string().min(2).max(100),
  village: z.string().max(100).optional().default(""),
  crop: z.string().min(2).max(50),
  language: z.enum(["en","hi","pa","mr","bn","gu","ta","te","kn"]),
  consent: z.literal(true),
}).strict();

function sha256(val: string) {
  return createHash("sha256").update(val).digest("hex");
}

function generateToken(payload: object) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", HMAC_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function ttl(days: number) {
  return Math.floor(Date.now() / 1000) + days * 86400;
}

export const handler = async (event: APIGatewayProxyEventV2) => {
  const requestId = event.requestContext.requestId;

  let body: unknown;
  try { body = JSON.parse(event.body ?? "{}"); }
  catch { return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: { code: "INVALID_JSON", message: "Invalid JSON body", requestId } }) }; }

  const parsed = SubscribeSchema.safeParse(body);
  if (!parsed.success) {
    const msg = parsed.error.errors.map(e => `${e.path.join(".")}: ${e.message}`).join("; ");
    return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: { code: "VALIDATION_ERROR", message: msg, requestId } }) };
  }

  const { name, email, state, district, village, crop, language } = parsed.data;
  const emailHash = sha256(email);

  // Idempotency check — look up by email hash
  try {
    const existing = await ddb.send(new GetCommand({
      TableName: TABLE,
      Key: { PK: `EMAIL#${emailHash}`, SK: "PROFILE" },
    }));
    if (existing.Item && existing.Item["status"] !== "ERASED") {
      return { statusCode: 202, headers: CORS, body: JSON.stringify({ message: "check_email_to_confirm", requestId }) };
    }
  } catch { /* not found, continue */ }

  const id = randomUUID();
  const now = new Date().toISOString();
  const ip = event.requestContext.http.sourceIp ?? "unknown";
  const ipHash = sha256(`kisanfrost-salt:${ip}`);

  // Subscriber record
  await ddb.send(new PutCommand({
    TableName: TABLE,
    Item: {
      PK: `SUB#${id}`, SK: "PROFILE",
      GSI1PK: `EMAIL#${emailHash}`, GSI1SK: "PROFILE",
      GSI2PK: `STATE#${state}#DIST#${district}`, GSI2SK: `CROP#${crop}`,
      entityType: "SUBSCRIBER",
      id, emailHash, state, district, village, crop, language,
      name, // Note: in production this would be KMS-encrypted
      status: "PENDING",
      createdAt: now, updatedAt: now,
      consentVersion: CONSENT_VERSION,
      consentTimestamp: now, consentIpHash: ipHash,
      ttl: ttl(1), // expire if not confirmed in 24h
    },
  }));

  // Also store email hash → id mapping for lookup
  await ddb.send(new PutCommand({
    TableName: TABLE,
    Item: {
      PK: `EMAIL#${emailHash}`, SK: "PROFILE",
      subscriberId: id, status: "PENDING",
      entityType: "EMAIL_INDEX", ttl: ttl(1),
    },
  }));

  // Consent record
  await ddb.send(new PutCommand({
    TableName: TABLE,
    Item: {
      PK: `SUB#${id}`, SK: `CONSENT#${now}`,
      entityType: "CONSENT",
      subscriberId: id, consentVersion: CONSENT_VERSION,
      consentTimestamp: now, ipHash, crop, state, language,
    },
  }));

  // Generate confirmation token
  const confirmToken = generateToken({ subscriberId: id, purpose: "CONFIRM", issuedAt: Math.floor(Date.now() / 1000) });
  const confirmUrl = API_URL
    ? `${API_URL}/v1/subscriptions/confirm?token=${confirmToken}`
    : `${FRONTEND_URL}/confirm?token=${confirmToken}`;

  // In a production deployment with SES verified, we'd send email here.
  // For dev, we return the confirm URL in the response so you can test it directly.
  console.log(`[DEV] Confirmation URL for ${email}: ${confirmUrl}`);

  return {
    statusCode: 202, headers: CORS,
    body: JSON.stringify({
      message: "check_email_to_confirm",
      requestId,
      subscriberId: id,
      // Only in dev — remove in production
      _devConfirmUrl: confirmUrl,
    }),
  };
};
