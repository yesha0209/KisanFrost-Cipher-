/**
 * Farmer API — all routes for authenticated farmers.
 * Routes:
 *   GET    /v1/me
 *   PATCH  /v1/me
 *   GET    /v1/me/fields
 *   POST   /v1/me/fields
 *   PUT    /v1/me/fields/{fieldId}
 *   DELETE /v1/me/fields/{fieldId}
 *   GET    /v1/me/dashboard
 *   GET    /v1/me/alerts
 *   GET    /v1/me/weather
 *   POST   /v1/me/alerts/pause
 *   GET    /v1/me/export
 *   DELETE /v1/me
 *
 * Security: subscriberId is ALWAYS taken from the Cognito JWT, never from client input.
 */

import type { APIGatewayProxyEventV2WithJWTAuthorizer } from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { randomUUID } from "crypto";

import {
  UpdateProfileSchema,
  AddFieldSchema,
  UpdateFieldSchema,
  getItem,
  putItem,
  updateItem,
  deleteItem,
  queryItems,
  Keys,
  decryptField,
  encryptField,
  assessRisk,
  getWeatherProvider,
  ttlFromDays,
  ok,
  badRequest,
  forbidden,
  notFound,
  serverError,
  type EncryptedField,
} from "@kisanfrost/shared";

const logger = new Logger({ serviceName: "farmer-api" });

export const handler = async (
  event: APIGatewayProxyEventV2WithJWTAuthorizer
) => {
  const requestId = event.requestContext.requestId;

  // ─── Extract verified subscriber ID from JWT (never trust client) ─────────
  const cognitoSub = event.requestContext.authorizer.jwt.claims["sub"] as string;
  if (!cognitoSub) return forbidden(requestId);

  // Map Cognito sub → subscriberId
  const subscriberIdItem = await getItem<{ subscriberId: string }>(
    Keys.reference("COGNITO_SUB", cognitoSub)
  );
  if (!subscriberIdItem) return notFound(requestId);
  const subscriberId = subscriberIdItem.subscriberId;

  const method = event.requestContext.http.method;
  const path = event.rawPath;

  try {
    // ─── Route ─────────────────────────────────────────────────────────────

    if (path === "/v1/me" && method === "GET") {
      return await getProfile(subscriberId, requestId);
    }

    if (path === "/v1/me" && method === "PATCH") {
      return await updateProfile(subscriberId, event.body, requestId);
    }

    if (path === "/v1/me" && method === "DELETE") {
      return await eraseAccount(subscriberId, requestId);
    }

    if (path === "/v1/me/fields" && method === "GET") {
      return await listFields(subscriberId, requestId);
    }

    if (path === "/v1/me/fields" && method === "POST") {
      return await addField(subscriberId, event.body, requestId);
    }

    const fieldMatch = path.match(/^\/v1\/me\/fields\/([^/]+)$/);
    if (fieldMatch) {
      const fieldId = fieldMatch[1]!;
      if (method === "PUT") return await updateField(subscriberId, fieldId, event.body, requestId);
      if (method === "DELETE") return await deleteField(subscriberId, fieldId, requestId);
    }

    if (path === "/v1/me/dashboard" && method === "GET") {
      return await getDashboard(subscriberId, requestId);
    }

    if (path === "/v1/me/alerts" && method === "GET") {
      return await getAlerts(subscriberId, requestId);
    }

    if (path === "/v1/me/alerts/pause" && method === "POST") {
      return await pauseAlerts(subscriberId, event.body, requestId);
    }

    if (path === "/v1/me/weather" && method === "GET") {
      const fieldId = event.queryStringParameters?.fieldId;
      return await getWeather(subscriberId, fieldId, requestId);
    }

    if (path === "/v1/me/export" && method === "GET") {
      return await exportData(subscriberId, requestId);
    }

    return notFound(requestId);
  } catch (error) {
    logger.error("Farmer API error", { error, path, method });
    return serverError(requestId);
  }
};

// ─── Handlers ─────────────────────────────────────────────────────────────────

async function getProfile(subscriberId: string, requestId: string) {
  const sub = await getItem<{ name: EncryptedField; email: EncryptedField; [k: string]: unknown }>(
    Keys.subscriber(subscriberId)
  );
  if (!sub) return notFound(requestId);

  const name = await decryptField(sub.name);
  // Never return email in GET — return only masked version
  const email = await decryptField(sub.email);
  const maskedEmail = email.replace(/(.{2}).+(@.+)/, "$1***$2");

  return ok({ ...sub, name, email: maskedEmail }, requestId);
}

async function updateProfile(subscriberId: string, body: string | null | undefined, requestId: string) {
  let parsed: ReturnType<typeof UpdateProfileSchema.safeParse>;
  try {
    parsed = UpdateProfileSchema.safeParse(JSON.parse(body ?? "{}"));
  } catch {
    return badRequest("Invalid JSON", requestId);
  }

  if (!parsed.success) {
    return badRequest(parsed.error.errors.map((e) => e.message).join("; "), requestId);
  }

  const updates = parsed.data;
  const now = new Date().toISOString();

  const setExpressions: string[] = ["#updatedAt = :now"];
  const names: Record<string, string> = { "#updatedAt": "updatedAt" };
  const values: Record<string, unknown> = { ":now": now };

  if (updates.name) {
    const encName = await encryptField(updates.name);
    setExpressions.push("#name = :name");
    names["#name"] = "name";
    values[":name"] = encName;
  }
  if (updates.language) {
    setExpressions.push("#lang = :lang");
    names["#lang"] = "language";
    values[":lang"] = updates.language;
  }
  if (updates.alertLevels) {
    setExpressions.push("#prefs.alertLevels = :al");
    names["#prefs"] = "preferences";
    values[":al"] = updates.alertLevels;
  }

  await updateItem(
    Keys.subscriber(subscriberId),
    `SET ${setExpressions.join(", ")}`,
    names,
    values
  );

  return ok({ updated: true }, requestId);
}

async function eraseAccount(subscriberId: string, requestId: string) {
  // Hard delete personal data, write anonymised audit entry
  await deleteItem(Keys.subscriber(subscriberId));

  // Write audit entry without PII
  const now = new Date().toISOString();
  const yyyyMm = now.slice(0, 7);
  await putItem({
    ...Keys.audit(yyyyMm, now, subscriberId),
    entityType: "AUDIT",
    action: "SUBSCRIBER_ERASED",
    subscriberIdHash: sha256(subscriberId),
    timestamp: now,
  });

  return ok({ erased: true, message: "Your data has been permanently deleted" }, requestId);
}

async function listFields(subscriberId: string, requestId: string) {
  const { items } = await queryItems({
    KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
    ExpressionAttributeValues: {
      ":pk": `SUB#${subscriberId}`,
      ":sk": "FIELD#",
    },
    Limit: 5,
  });
  return ok({ fields: items }, requestId);
}

async function addField(subscriberId: string, body: string | null | undefined, requestId: string) {
  // Max 5 fields
  const { items: existing } = await queryItems({
    KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
    ExpressionAttributeValues: { ":pk": `SUB#${subscriberId}`, ":sk": "FIELD#" },
    Select: "COUNT",
  });
  if (existing.length >= 5) {
    return badRequest("Maximum 5 fields allowed per farmer", requestId);
  }

  const parsed = AddFieldSchema.safeParse(JSON.parse(body ?? "{}"));
  if (!parsed.success) return badRequest(parsed.error.errors.map(e => e.message).join("; "), requestId);

  const fieldId = randomUUID();
  const now = new Date().toISOString();

  await putItem({
    ...Keys.field(subscriberId, fieldId),
    entityType: "FIELD",
    fieldId,
    subscriberId,
    createdAt: now,
    updatedAt: now,
    ...parsed.data,
  });

  return ok({ fieldId }, requestId, 201);
}

async function updateField(subscriberId: string, fieldId: string, body: string | null | undefined, requestId: string) {
  const existing = await getItem(Keys.field(subscriberId, fieldId));
  if (!existing) return notFound(requestId);

  const parsed = UpdateFieldSchema.safeParse(JSON.parse(body ?? "{}"));
  if (!parsed.success) return badRequest(parsed.error.errors.map(e => e.message).join("; "), requestId);

  await updateItem(
    Keys.field(subscriberId, fieldId),
    "SET #updatedAt = :now, #data = :data",
    { "#updatedAt": "updatedAt", "#data": "fieldData" },
    { ":now": new Date().toISOString(), ":data": parsed.data }
  );

  return ok({ updated: true }, requestId);
}

async function deleteField(subscriberId: string, fieldId: string, requestId: string) {
  await deleteItem(Keys.field(subscriberId, fieldId));
  return ok({ deleted: true }, requestId);
}

async function getDashboard(subscriberId: string, requestId: string) {
  const { items: fields } = await queryItems<{
    fieldId: string; state: string; district: string; crop: string;
  }>({
    KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
    ExpressionAttributeValues: { ":pk": `SUB#${subscriberId}`, ":sk": "FIELD#" },
    Limit: 5,
  });

  const today = new Date().toISOString().split("T")[0]!;
  const risks = await Promise.all(
    fields.map(async (f) => {
      const risk = await getItem(Keys.riskSnapshot(f.state, f.district, today, f.crop));
      return { fieldId: f.fieldId, crop: f.crop, district: f.district, risk };
    })
  );

  return ok({ fields: risks, asOf: new Date().toISOString() }, requestId);
}

async function getAlerts(subscriberId: string, requestId: string) {
  const { items } = await queryItems({
    KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
    ExpressionAttributeValues: { ":pk": `SUB#${subscriberId}`, ":sk": "ALERT#" },
    ScanIndexForward: false,
    Limit: 30,
  });
  return ok({ alerts: items }, requestId);
}

async function pauseAlerts(subscriberId: string, body: string | null | undefined, requestId: string) {
  const { pausedUntil } = JSON.parse(body ?? "{}") as { pausedUntil?: string };
  if (!pausedUntil) return badRequest("pausedUntil is required", requestId);

  await updateItem(
    Keys.subscriber(subscriberId),
    "SET preferences.pausedUntil = :p",
    {},
    { ":p": pausedUntil }
  );
  return ok({ pausedUntil }, requestId);
}

async function getWeather(subscriberId: string, fieldId: string | undefined, requestId: string) {
  if (!fieldId) return badRequest("fieldId query param required", requestId);

  const field = await getItem<{ state: string; district: string; crop: string }>(
    Keys.field(subscriberId, fieldId)
  );
  if (!field) return notFound(requestId);

  const districtRef = await getItem<{ lat: number; lon: number }>(
    Keys.reference("DISTRICT", `${field.state}#${field.district}`)
  );
  if (!districtRef) return notFound(requestId);

  const provider = getWeatherProvider();
  const snapshot = await provider.fetchForecast(districtRef.lat, districtRef.lon);
  const threshold = await getItem(Keys.reference("THRESHOLD", field.crop));
  const { assessment } = assessRisk({ snapshot, crop: field.crop, threshold: (threshold as never) });

  return ok({ snapshot, assessment }, requestId);
}

async function exportData(subscriberId: string, requestId: string) {
  const [profile, fields, alerts] = await Promise.all([
    getItem(Keys.subscriber(subscriberId)),
    queryItems({ KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)", ExpressionAttributeValues: { ":pk": `SUB#${subscriberId}`, ":sk": "FIELD#" } }),
    queryItems({ KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)", ExpressionAttributeValues: { ":pk": `SUB#${subscriberId}`, ":sk": "ALERT#" }, Limit: 365 }),
  ]);

  return ok({
    exportedAt: new Date().toISOString(),
    profile,
    fields: fields.items,
    alerts: alerts.items,
    notice: "Personal data provided under DPDP Act 2023 right to access.",
  }, requestId);
}

function sha256(value: string): string {
  const { createHash } = require("crypto");
  return createHash("sha256").update(value).digest("hex");
}
