import type { APIGatewayProxyEventV2 } from "aws-lambda";

export const handler = async (_event: APIGatewayProxyEventV2) => ({
  statusCode: 200,
  headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
  body: JSON.stringify({
    status: "ok",
    service: "kisanfrost-api",
    region: process.env.AWS_REGION ?? "ap-southeast-2",
    timestamp: new Date().toISOString(),
  }),
});
