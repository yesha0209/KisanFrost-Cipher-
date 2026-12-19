/**
 * GET /v1/risk?state=&district=&crop=
 * Returns frost risk for a location and crop. Cached 30 min in DynamoDB.
 * Self-contained — no workspace imports.
 */
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";

const REGION = process.env.AWS_REGION ?? "ap-southeast-2";
const TABLE = process.env.DYNAMODB_TABLE ?? "kisanfrost-dev";
const CACHE_MINUTES = 30;

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }), {
  marshallOptions: { removeUndefinedValues: true },
});

const CORS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
};

const DISCLAIMER =
  "Advisory only. Based on weather forecast data. Consult your local KVK for critical decisions.";

// Crop thresholds (°C)
const THRESHOLDS: Record<string, { high: number; medium: number }> = {
  wheat:    { high: 2, medium: 5 },
  mustard:  { high: 3, medium: 6 },
  potato:   { high: 0, medium: 3 },
  tomato:   { high: 2, medium: 7 },
  rice:     { high: 10, medium: 15 },
  sugarcane:{ high: 0, medium: 5 },
  default:  { high: 2, medium: 5 },
};

// District coordinates (lat/lon)
const DISTRICT_COORDS: Record<string, { lat: number; lon: number }> = {
  "PB#ASR": { lat: 31.634, lon: 74.872 },
  "PB#LDH": { lat: 30.901, lon: 75.857 },
  "PB#PTA": { lat: 30.340, lon: 76.387 },
  "PB#JLD": { lat: 31.326, lon: 75.576 },
  "HR#KNL": { lat: 29.686, lon: 76.991 },
  "HR#HIS": { lat: 29.149, lon: 75.722 },
  "UP#AGR": { lat: 27.177, lon: 78.008 },
  "UP#LKO": { lat: 26.847, lon: 80.946 },
  "UP#MRT": { lat: 28.984, lon: 77.706 },
  "MH#PNE": { lat: 18.520, lon: 73.857 },
  "MH#NGP": { lat: 21.146, lon: 79.088 },
  "GJ#AHM": { lat: 23.023, lon: 72.571 },
  "RJ#JIP": { lat: 26.912, lon: 75.787 },
  "MP#BHO": { lat: 23.260, lon: 77.413 },
  "UK#DDN": { lat: 30.317, lon: 78.032 },
  "DL#DL1": { lat: 28.651, lon: 77.228 },
};

async function fetchWeather(lat: number, lon: number) {
  const params = new URLSearchParams({
    latitude: String(lat), longitude: String(lon),
    hourly: "temperature_2m,relative_humidity_2m,wind_speed_10m",
    forecast_days: "2", timezone: "Asia/Kolkata",
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Weather API error: ${res.status}`);
  const data = await res.json() as { hourly: { temperature_2m: number[]; relative_humidity_2m: number[]; wind_speed_10m: number[] } };
  const temps = data.hourly.temperature_2m.slice(0, 24);
  const humidity = data.hourly.relative_humidity_2m.slice(0, 24);
  const wind = data.hourly.wind_speed_10m.slice(0, 24);
  return {
    minTempC: Math.min(...temps),
    maxTempC: Math.max(...temps),
    avgHumidity: humidity.reduce((a, b) => a + b, 0) / humidity.length,
    avgWindKph: wind.reduce((a, b) => a + b, 0) / wind.length,
    hoursBelow0: temps.filter(t => t < 0).length,
    hoursBelow2: temps.filter(t => t < 2).length,
    hoursBelow5: temps.filter(t => t < 5).length,
    fetchedAt: new Date().toISOString(),
    temps24h: temps,
  };
}

function assessRisk(minTemp: number, crop: string): { level: "LOW" | "MEDIUM" | "HIGH"; reasons: string[] } {
  const t = THRESHOLDS[crop.toLowerCase()] ?? THRESHOLDS.default!;
  const reasons: string[] = [];
  let level: "LOW" | "MEDIUM" | "HIGH" = "LOW";

  if (minTemp <= t.high) {
    level = "HIGH";
    reasons.push(`Temperature ${minTemp}°C is below HIGH threshold (${t.high}°C)`);
  } else if (minTemp <= t.medium) {
    level = "MEDIUM";
    reasons.push(`Temperature ${minTemp}°C is below MEDIUM threshold (${t.medium}°C)`);
  } else {
    reasons.push("Temperature above risk thresholds");
  }
  return { level, reasons };
}

export const handler = async (event: APIGatewayProxyEventV2) => {
  const qs = event.queryStringParameters ?? {};
  const state = qs.state?.toUpperCase();
  const district = qs.district?.toUpperCase();
  const crop = qs.crop?.toLowerCase() ?? "wheat";

  if (!state || !district) {
    return {
      statusCode: 400, headers: CORS,
      body: JSON.stringify({ error: { code: "MISSING_PARAMS", message: "state and district are required" } }),
    };
  }

  const today = new Date().toISOString().split("T")[0]!;
  const cacheKey = { PK: `LOC#${state}#${district}`, SK: `DATE#${today}#CROP#${crop}` };

  // Check cache
  try {
    const cached = await ddb.send(new GetCommand({ TableName: TABLE, Key: cacheKey }));
    if (cached.Item?.cachedAt) {
      const ageMin = (Date.now() - new Date(cached.Item.cachedAt as string).getTime()) / 60000;
      if (ageMin < CACHE_MINUTES) {
        return { statusCode: 200, headers: { ...CORS, "X-Cache": "HIT" }, body: JSON.stringify({ data: cached.Item.assessment }) };
      }
    }
  } catch { /* cache miss */ }

  // Find coordinates
  const coordKey = `${state}#${district}`;
  const coords = DISTRICT_COORDS[coordKey];
  if (!coords) {
    return {
      statusCode: 404, headers: CORS,
      body: JSON.stringify({ error: { code: "DISTRICT_NOT_FOUND", message: `District ${district} not found in state ${state}` } }),
    };
  }

  // Fetch weather
  let weather;
  try {
    weather = await fetchWeather(coords.lat, coords.lon);
  } catch (e) {
    return { statusCode: 503, headers: CORS, body: JSON.stringify({ error: { code: "WEATHER_UNAVAILABLE", message: "Weather data unavailable" } }) };
  }

  const { level, reasons } = assessRisk(weather.minTempC, crop);

  const assessment = {
    riskLevel: level,
    minTemperatureC: weather.minTempC,
    maxTemperatureC: weather.maxTempC,
    forecastWindow: "next 24 hours",
    reasonCodes: reasons,
    confidence: "HIGH",
    dataAsOf: weather.fetchedAt,
    avgHumidity: Math.round(weather.avgHumidity),
    avgWindKph: Math.round(weather.avgWindKph),
    hoursBelow0: weather.hoursBelow0,
    hoursBelow5: weather.hoursBelow5,
    temps24h: weather.temps24h,
    state, district, crop,
    disclaimer: DISCLAIMER,
  };

  // Cache result
  try {
    await ddb.send(new PutCommand({
      TableName: TABLE,
      Item: { ...cacheKey, entityType: "RISK_SNAPSHOT", assessment, cachedAt: new Date().toISOString(),
        ttl: Math.floor(Date.now() / 1000) + 30 * 86400 },
    }));
  } catch { /* non-critical */ }

  return { statusCode: 200, headers: { ...CORS, "X-Cache": "MISS" }, body: JSON.stringify({ data: assessment }) };
};
