/**
 * Standardised API Gateway HTTP API response helpers.
 * Every response uses the same envelope: { data } or { error: { code, message, requestId } }
 * No personal data is ever included in error messages.
 */

import type { APIGatewayProxyResultV2 } from "aws-lambda";

const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN ?? "https://www.kisanfrost.in";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": FRONTEND_ORIGIN,
  "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Amz-Date",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Cache-Control": "no-store",
};

export function ok<T>(
  data: T,
  requestId: string,
  statusCode = 200,
  extraHeaders?: Record<string, string>
): APIGatewayProxyResultV2 {
  return {
    statusCode,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json", ...extraHeaders },
    body: JSON.stringify({ data, requestId }),
  };
}

export function accepted(
  messageKey: string,
  requestId: string
): APIGatewayProxyResultV2 {
  return {
    statusCode: 202,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    body: JSON.stringify({ message: messageKey, requestId }),
  };
}

export function err(
  statusCode: number,
  code: string,
  message: string,
  requestId: string
): APIGatewayProxyResultV2 {
  return {
    statusCode,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    body: JSON.stringify({ error: { code, message, requestId } }),
  };
}

export function badRequest(message: string, requestId: string) {
  return err(400, "BAD_REQUEST", message, requestId);
}

export function unauthorized(requestId: string) {
  return err(401, "UNAUTHORIZED", "Authentication required", requestId);
}

export function forbidden(requestId: string) {
  return err(403, "FORBIDDEN", "You do not have permission for this action", requestId);
}

export function notFound(requestId: string) {
  return err(404, "NOT_FOUND", "Resource not found", requestId);
}

export function conflict(message: string, requestId: string) {
  return err(409, "CONFLICT", message, requestId);
}

export function serverError(requestId: string) {
  return err(500, "INTERNAL_ERROR", "An unexpected error occurred", requestId);
}

/** Redirect response (for GET /v1/subscriptions/confirm) */
export function redirect(location: string): APIGatewayProxyResultV2 {
  return {
    statusCode: 302,
    headers: { Location: location },
    body: "",
  };
}
