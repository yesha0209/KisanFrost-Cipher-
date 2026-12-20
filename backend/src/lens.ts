import { DISTRICTS, districtKey, findCrop } from "../shared/catalog";
import { assess, type Risk } from "../shared/risk";
import type { Forecast } from "../shared/weather";
import { fail, ok, type Event, type Result } from "./common";
import { getStore } from "./store";

export interface LensDot {
  state: string; code: string; name: string; lat: number; lon: number;
  risk: Risk | null; minTempC: number | null; dataAsOf: string | null;
}
const MAX_AGE_H = 12;

/**
 * GET /v1/lens?crop=wheat
 * One dot per district, from the forecasts the scheduled pipeline stored.
 * Districts with no recent snapshot come back with risk = null (shown grey).
 */
export const handler = async (e: Event): Promise<Result> => {
  const crop = (e.queryStringParameters?.crop ?? "wheat").toLowerCase();
  if (!findCrop(crop)) return fail(400, "UNKNOWN_CROP", `Crop "${crop}" is not supported`);

  const now = new Date();
  const snaps = await getStore().batchGet(DISTRICTS.map((d) => ({ pk: `SNAP#${districtKey(d)}`, sk: "LATEST" })));
  const byKey = new Map(snaps.map((s) => [s.PK as string, s]));

  const dots: LensDot[] = DISTRICTS.map((d) => {
    const base = { state: d.state, code: d.code, name: d.name, lat: d.lat, lon: d.lon };
    const s = byKey.get(`SNAP#${districtKey(d)}`);
    if (!s || (now.getTime() - Date.parse(s.fetchedAt)) / 3600_000 > MAX_AGE_H) {
      return { ...base, risk: null, minTempC: null, dataAsOf: null };
    }
    try {
      const a = assess(s.forecast as Forecast, crop, now);
      return { ...base, risk: a.risk, minTempC: a.minTempC, dataAsOf: a.dataAsOf };
    } catch { return { ...base, risk: null, minTempC: null, dataAsOf: null }; }
  });

  return ok(
    { crop, generatedAt: now.toISOString(), coverage: { withData: dots.filter((d) => d.risk).length, total: dots.length }, districts: dots },
    { "Cache-Control": "public, max-age=300" },
  );
};
