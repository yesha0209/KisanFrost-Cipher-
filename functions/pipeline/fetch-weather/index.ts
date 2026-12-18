/**
 * Pipeline Step 1 — Fetch and cache weather per district.
 * Called by Step Functions Map state (max concurrency 10).
 */

import { Logger } from "@aws-lambda-powertools/logger";
import { Metrics, MetricUnit } from "@aws-lambda-powertools/metrics";

import {
  getWeatherProvider,
  putItem,
  Keys,
  ttlFromDays,
} from "@kisanfrost/shared";

const logger = new Logger({ serviceName: "pipeline-fetch-weather" });
const metrics = new Metrics({ namespace: "KisanFrost", serviceName: "pipeline" });

interface Input {
  stateCode: string;
  districtCode: string;
  districtName: string;
  lat: number;
  lon: number;
}

export const handler = async (input: Input) => {
  const { stateCode, districtCode, lat, lon } = input;

  logger.appendKeys({ stateCode, districtCode });

  const provider = getWeatherProvider();

  try {
    const snapshot = await provider.fetchForecast(lat, lon);
    const ts = new Date().toISOString();

    await putItem({
      ...Keys.weatherCache(stateCode, districtCode, ts),
      entityType: "WEATHER_CACHE",
      snapshot,
      providerName: provider.name,
      fetchedAt: ts,
      ttl: ttlFromDays(2),
    });

    logger.info("Weather cached", { stateCode, districtCode, minTemp: snapshot.minTempC });
    metrics.addMetric("WeatherFetched", MetricUnit.Count, 1);

    return { stateCode, districtCode, snapshot, success: true };
  } catch (error) {
    logger.error("Weather fetch failed", { error });
    metrics.addMetric("WeatherFetchFailed", MetricUnit.Count, 1);
    throw error; // Step Functions will retry with backoff
  } finally {
    metrics.publishStoredMetrics();
  }
};
