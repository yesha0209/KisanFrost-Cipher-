/**
 * GET /v1/health
 * Liveness check — no secrets, no DB calls.
 */
import type { APIGatewayProxyEventV2 } from "aws-lambda";

export const handler = async (_event: APIGatewayProxyEventV2) => ({
  statusCode: 200,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    status: "ok",
    service: "kisanfrost-api",
    region: process.env.AWS_REGION ?? "ap-south-1",
    timestamp: new Date().toISOString(),
  }),
});
