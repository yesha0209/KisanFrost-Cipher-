/**
 * GET /v1/subscriptions/confirm?token=
 * Self-contained Lambda — no workspace imports.
 */
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { createHmac, timingSafeEqual } from "crypto";

const REGION = process.env.AWS_REGION ?? "ap-southeast-2";
const TABLE = process.env.DYNAMODB_TABLE ?? "kisanfrost-dev";
const FRONTEND_URL = process.env.FRONTEND_URL ?? "http://localhost:5173";
const HMAC_SECRET = process.env.HMAC_SECRET ?? "kisanfrost-dev-secret-change-in-prod";
const TOKEN_EXPIRY = 24 * 60 * 60;

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }));

function verifyToken(token: string) {
  try {
    const [encoded, sig] = token.split(".");
    if (!encoded || !sig) return null;
    const expected = createHmac("sha256", HMAC_SECRET).update(encoded).digest("base64url");
    const a = Buffer.from(sig, "base64url"), b = Buffer.from(expected, "base64url");
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as { subscriberId: string; purpose: string; issuedAt: number };
    if (Math.floor(Date.now() / 1000) - payload.issuedAt > TOKEN_EXPIRY) return null;
    return payload;
  } catch { return null; }
}

export const handler = async (event: APIGatewayProxyEventV2) => {
  const token = event.queryStringParameters?.token;
  if (!token) return { statusCode: 302, headers: { Location: `${FRONTEND_URL}/subscribe/error?code=MISSING_TOKEN` }, body: "" };

  const payload = verifyToken(token);
  if (!payload || payload.purpose !== "CONFIRM")
    return { statusCode: 302, headers: { Location: `${FRONTEND_URL}/subscribe/error?code=INVALID_TOKEN` }, body: "" };

  const sub = await ddb.send(new GetCommand({ TableName: TABLE, Key: { PK: `SUB#${payload.subscriberId}`, SK: "PROFILE" } }));
  if (!sub.Item) return { statusCode: 302, headers: { Location: `${FRONTEND_URL}/subscribe/error?code=NOT_FOUND` }, body: "" };
  if (sub.Item["status"] === "ACTIVE") return { statusCode: 302, headers: { Location: `${FRONTEND_URL}/subscribe/success?already=true` }, body: "" };
  if (sub.Item["status"] !== "PENDING") return { statusCode: 302, headers: { Location: `${FRONTEND_URL}/subscribe/error?code=INVALID_STATUS` }, body: "" };

  await ddb.send(new UpdateCommand({
    TableName: TABLE,
    Key: { PK: `SUB#${payload.subscriberId}`, SK: "PROFILE" },
    UpdateExpression: "SET #s = :active, #u = :now REMOVE #ttl",
    ExpressionAttributeNames: { "#s": "status", "#u": "updatedAt", "#ttl": "ttl" },
    ExpressionAttributeValues: { ":active": "ACTIVE", ":now": new Date().toISOString() },
  }));

  // Also update email index
  await ddb.send(new UpdateCommand({
    TableName: TABLE,
    Key: { PK: `EMAIL#${sub.Item["emailHash"]}`, SK: "PROFILE" },
    UpdateExpression: "SET #s = :active REMOVE #ttl",
    ExpressionAttributeNames: { "#s": "status", "#ttl": "ttl" },
    ExpressionAttributeValues: { ":active": "ACTIVE" },
  }));

  return { statusCode: 302, headers: { Location: `${FRONTEND_URL}/subscribe/success` }, body: "" };
};
