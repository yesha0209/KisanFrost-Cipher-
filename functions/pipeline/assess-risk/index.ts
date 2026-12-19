/**
 * Pipeline Step 2 — Compute risk per district per crop.
 */

import { Logger } from "@aws-lambda-powertools/logger";
import { Metrics, MetricUnit } from "@aws-lambda-powertools/metrics";

import {
  assessRisk,
  getItem,
  putItem,
  queryItems,
  Keys,
  ttlFromDays,
  type WeatherSnapshot,
} from "@kisanfrost/shared";

const logger = new Logger({ serviceName: "pipeline-assess-risk" });
const metrics = new Metrics({ namespace: "KisanFrost", serviceName: "pipeline" });

interface Input {
  stateCode: string;
  districtCode: string;
  snapshot: WeatherSnapshot;
}

export const handler = async (input: Input) => {
  const { stateCode, districtCode, snapshot } = input;
  const today = new Date().toISOString().split("T")[0]!;

  // Get all distinct crops for this district from subscriber index (GSI2)
  const { items: subscribers } = await queryItems<{ crop: string }>({
    IndexName: "GSI2",
    KeyConditionExpression: "GSI2PK = :loc",
    ExpressionAttributeValues: {
      ":loc": `STATE#${stateCode}#DIST#${districtCode}`,
    },
    ProjectionExpression: "crop",
  });

  const crops = [...new Set(subscribers.map((s) => s.crop))];
  const results: Array<{ crop: string; riskLevel: string }> = [];

  for (const crop of crops) {
    const thresholdItem = await getItem<{ threshold: unknown }>(
      Keys.reference("THRESHOLD", crop)
    );

    const { assessment } = assessRisk({
      snapshot,
      crop,
      threshold: thresholdItem?.threshold as never,
    });

    await putItem({
      ...Keys.riskSnapshot(stateCode, districtCode, today, crop),
      entityType: "RISK_SNAPSHOT",
      assessment,
      cachedAt: new Date().toISOString(),
      stateCode,
      districtCode,
      crop,
      date: today,
      ttl: ttlFromDays(30),
    });

    results.push({ crop, riskLevel: assessment.riskLevel });
    metrics.addMetric(`Risk_${assessment.riskLevel}`, MetricUnit.Count, 1);
    logger.info("Risk computed", { stateCode, districtCode, crop, riskLevel: assessment.riskLevel });
  }

  metrics.publishStoredMetrics();
  return { stateCode, districtCode, results };
};
