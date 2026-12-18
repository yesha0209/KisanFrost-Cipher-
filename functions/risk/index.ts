/**
 * GET /v1/risk?state=&district=&village=&crop=
 * Returns current risk assessment for a location and crop.
 * Cached 30 minutes in DynamoDB.
 */

import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { Tracer } from "@aws-lambda-powertools/tracer";
import { Metrics, MetricUnit } from "@aws-lambda-powertools/metrics";

import {
  RiskQuerySchema,
  assessRisk,
  getWeatherProvider,
  getItem,
  putItem,
  Keys,
  ttlFromDays,
  ok,
  badRequest,
  serverError,
  type WeatherSnapshot,
  type RiskAssessment,
} from "@kisanfrost/shared";

const logger = new Logger({ serviceName: "risk" });
const tracer = new Tracer({ serviceName: "risk" });
const metrics = new Metrics({ namespace: "KisanFrost", serviceName: "risk" });

const CACHE_MINUTES = 30;
const TABLE = process.env.DYNAMODB_TABLE ?? "kisanfrost";

interface DistrictRef {
  lat: number;
  lon: number;
  name: string;
}

interface CachedRisk {
  assessment: RiskAssessment;
  cachedAt: string;
}

export const handler = async (event: APIGatewayProxyEventV2) => {
  const requestId = event.requestContext.requestId;
  logger.appendKeys({ requestId });

  try {
    // ─── Validate query params ───────────────────────────────────────────────
    const parsed = RiskQuerySchema.safeParse(event.queryStringParameters ?? {});
    if (!parsed.success) {
      return badRequest(
        parsed.error.errors.map((e) => e.message).join("; "),
        requestId
      );
    }

    const { state, district, crop } = parsed.data;

    // ─── Check DynamoDB cache (30 min) ────────────────────────────────────
    const today = new Date().toISOString().split("T")[0]!;
    const cacheKey = Keys.riskSnapshot(state, district, today, crop);
    const cached = await getItem<CachedRisk & { cachedAt: string }>(cacheKey);

    if (cached) {
      const ageMin =
        (Date.now() - new Date(cached.cachedAt).getTime()) / 60000;
      if (ageMin < CACHE_MINUTES) {
        logger.info("Risk cache hit", { state, district, crop });
        metrics.addMetric("RiskCacheHit", MetricUnit.Count, 1);
        return ok(cached.assessment, requestId, 200, {
          "Cache-Control": `max-age=${Math.floor((CACHE_MINUTES - ageMin) * 60)}`,
          "X-Cache": "HIT",
        });
      }
    }

    // ─── Fetch district coordinates from reference data ───────────────────
    const districtRef = await getItem<DistrictRef>(
      Keys.reference("DISTRICT", `${state}#${district}`)
    );

    if (!districtRef) {
      return badRequest(
        `District '${district}' not found in state '${state}'`,
        requestId
      );
    }

    // ─── Fetch weather ─────────────────────────────────────────────────────
    const provider = getWeatherProvider();
    let snapshot: WeatherSnapshot;
    try {
      snapshot = await provider.fetchForecast(districtRef.lat, districtRef.lon);
      metrics.addMetric("WeatherFetchSuccess", MetricUnit.Count, 1);
    } catch (error) {
      logger.error("Weather fetch failed", { error, provider: provider.name });
      metrics.addMetric("WeatherFetchFailure", MetricUnit.Count, 1);
      return serverError(requestId);
    }

    // ─── Load crop threshold from DynamoDB ────────────────────────────────
    const thresholdItem = await getItem<{ threshold: unknown }>(
      Keys.reference("THRESHOLD", crop)
    );

    // ─── Compute risk ──────────────────────────────────────────────────────
    const { assessment } = assessRisk({
      snapshot,
      crop,
      threshold: thresholdItem?.threshold as never,
    });

    // ─── Cache result ──────────────────────────────────────────────────────
    await putItem({
      ...cacheKey,
      entityType: "RISK_SNAPSHOT",
      assessment,
      cachedAt: new Date().toISOString(),
      state,
      district,
      crop,
      ttl: ttlFromDays(30),
    });

    logger.info("Risk assessed", {
      state,
      district,
      crop,
      riskLevel: assessment.riskLevel,
    });

    metrics.addMetric("RiskAssessed", MetricUnit.Count, 1);
    metrics.addMetric(
      `RiskLevel_${assessment.riskLevel}`,
      MetricUnit.Count,
      1
    );

    return ok(assessment, requestId, 200, {
      "Cache-Control": `max-age=${CACHE_MINUTES * 60}`,
      "X-Cache": "MISS",
    });
  } catch (error) {
    logger.error("Risk endpoint failed", { error });
    return serverError(requestId);
  } finally {
    metrics.publishStoredMetrics();
  }
};
