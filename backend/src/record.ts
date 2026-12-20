import { ok, type Result } from "./common";
import { getStore } from "./store";

/**
 * GET /v1/track-record
 * How often yesterday's risk level matched what the weather model later reported
 * for the same hours. Counters are written by the pipeline's verification pass.
 */
export const handler = async (_e?: unknown): Promise<Result> => {
  const store = getStore();
  const [stats, recent] = await Promise.all([
    store.get("STATS#TRACK", "TOTAL"),
    store.query({ index: "GSI3", pk: "PRED#DONE", desc: true, limit: 12 }),
  ]);
  const total = Number(stats?.total ?? 0), right = Number(stats?.right ?? 0);
  return ok(
    {
      total, right,
      meanAbsErrorC: total ? Math.round((Number(stats?.absErrSum ?? 0) / total) * 10) / 10 : null,
      method:
        "Each evening we log the risk level we expect for the next 24 hours. After the night has passed we " +
        "re-read the weather model's own values for those hours and compare. It is not a field thermometer.",
      recent: recent.map((r) => ({
        date: r.SK, state: r.state, district: r.district, crop: r.crop,
        predictedRisk: r.predictedRisk, predictedMinC: r.predictedMinC,
        actualRisk: r.actualRisk, actualMinC: r.actualMinC, right: !!r.right,
      })),
    },
    { "Cache-Control": "public, max-age=300" },
  );
};
