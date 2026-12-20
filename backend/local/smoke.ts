/**
 * Checks the REAL weather source from your own machine:  npm run smoke
 * Fetches Ludhiana from Open-Meteo and runs the same risk engine the API uses.
 */
import { findDistrict } from "../shared/catalog";
import { assess } from "../shared/risk";
import { fetchForecasts, openMeteoUrl } from "../shared/weather";

const d = findDistrict("PB", "LDH")!;
console.log("GET", openMeteoUrl([d]));
const [f] = await fetchForecasts([d]);
console.log(`received ${f!.hours.length} hourly points, first ${f!.hours[0]!.t}, last ${f!.hours.at(-1)!.t}`);
for (const crop of ["wheat", "mustard", "potato"]) {
  const a = assess(f!, crop);
  console.log(`${crop.padEnd(8)} risk=${a.risk.padEnd(6)} low=${a.minTempC}C at ${a.coldestAt} (thresholds high<=${a.thresholds.high}, medium<=${a.thresholds.medium})`);
}
console.log("OK: live weather + risk engine work.");
