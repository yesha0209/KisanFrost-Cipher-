import { findCrop, findDistrict, getAdvice, LANGS } from "../shared/catalog";
import { assess } from "../shared/risk";
import { fail, log, ok, type Event, type Result } from "./common";
import { loadForecast } from "./forecasts";

/**
 * GET /v1/risk?state=PB&district=LDH&crop=wheat&lang=hi
 * Risk for the next 24 hours plus a 48 hour temperature series for charts.
 */
export const handler = async (e: Event): Promise<Result> => {
  const q = e.queryStringParameters ?? {};
  const state = (q.state ?? "").toUpperCase();
  const code = (q.district ?? "").toUpperCase();
  const crop = (q.crop ?? "").toLowerCase();
  const lang = (LANGS as string[]).includes(q.lang ?? "") ? q.lang! : "en";

  if (!state || !code || !crop) return fail(400, "MISSING_PARAMS", "state, district and crop are required");
  const d = findDistrict(state, code);
  if (!d) return fail(404, "DISTRICT_NOT_FOUND", `District ${code} not found in state ${state}`);
  if (!findCrop(crop)) return fail(400, "UNKNOWN_CROP", `Crop "${crop}" is not supported`);

  try {
    const { forecast, cache } = await loadForecast(d);
    const a = assess(forecast, crop);
    return ok(
      {
        ...a, state, district: code, districtName: d.name, lat: d.lat, lon: d.lon, crop,
        advice: getAdvice(crop, state, lang), source: "api", cache,
      },
      { "Cache-Control": "public, max-age=120" },
    );
  } catch (err) {
    log("error", "risk failed", { err: (err as Error).message });
    return fail(503, "WEATHER_UNAVAILABLE", "The forecast is not available right now. Please try again shortly.");
  }
};
