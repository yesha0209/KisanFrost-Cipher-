import { cropsForState, findState, listDistricts, listStates } from "../shared/catalog";
import { fail, ok, type Event, type Result } from "./common";

/** GET /v1/metadata/states | /districts?state= | /crops?state= */
export const handler = async (e: Event): Promise<Result> => {
  const q = e.queryStringParameters ?? {};
  const state = q.state?.toUpperCase();
  const cache = { "Cache-Control": "public, max-age=3600" };

  if (e.rawPath.endsWith("/states")) return ok(listStates(), cache);

  if (e.rawPath.endsWith("/districts")) {
    if (!state || !findState(state)) return fail(400, "UNKNOWN_STATE", "state must be a valid state code, e.g. PB");
    return ok(listDistricts(state), cache);
  }
  if (e.rawPath.endsWith("/crops")) {
    if (state && !findState(state)) return fail(400, "UNKNOWN_STATE", "state must be a valid state code, e.g. PB");
    return ok(cropsForState(state), cache);
  }
  return fail(404, "NOT_FOUND", "No such metadata resource");
};
