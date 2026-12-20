import { describe, expect, it } from "vitest";
import { cropsForState, DISTRICTS, findDistrict, getAdvice, nearestDistrict, STATES } from "../shared/catalog";
import { assess } from "../shared/risk";
import { istDateString, parseOpenMeteo, syntheticForecast } from "../shared/weather";

// 2026-12-19 18:30 IST
const NOW = new Date("2026-12-19T18:30:00+05:30");
const LDH = findDistrict("PB", "LDH")!;

describe("risk engine", () => {
  it("is LOW on a mild night", () => {
    expect(assess(syntheticForecast(LDH, NOW, 12), "wheat", NOW).risk).toBe("LOW");
  });
  it("is MEDIUM between the high and medium thresholds", () => {
    // wheat: high <= 2, medium <= 4 (sample thresholds)
    expect(assess(syntheticForecast(LDH, NOW, 3.5), "wheat", NOW).risk).toBe("MEDIUM");
  });
  it("is HIGH at or below the high threshold", () => {
    const a = assess(syntheticForecast(LDH, NOW, 1), "wheat", NOW);
    expect(a.risk).toBe("HIGH");
    expect(a.reasonCodes).toContain("TEMP_BELOW_HIGH_THRESHOLD");
  });
  it("escalates to HIGH after sustained sub-zero hours", () => {
    const a = assess(syntheticForecast(LDH, NOW, -2, { amplitude: 3 }), "potato", NOW);
    expect(a.risk).toBe("HIGH");
  });
  it("uses a different threshold per crop and flags unknown crops", () => {
    const f = syntheticForecast(LDH, NOW, 3);
    expect(assess(f, "wheat", NOW).thresholds).not.toEqual(assess(f, "tomato", NOW).thresholds);
    expect(assess(f, "no-such-crop", NOW).usedDefaultThreshold).toBe(true);
  });
  it("looks at the NEXT 24 hours from now, not the calendar day", () => {
    const a = assess(syntheticForecast(LDH, NOW, 2), "wheat", NOW);
    // coldest point is the coming dawn (~05:30 IST), roughly 11 hours away
    expect(a.coldestAt.slice(11, 13)).toMatch(/0[4-6]/);
    expect(a.hoursUntilColdest).toBeGreaterThanOrEqual(10);
    expect(a.hoursUntilColdest).toBeLessThanOrEqual(12);
    expect(a.windowEndMs - a.windowStartMs).toBe(24 * 3600_000);
    expect(a.hourly).toHaveLength(48);
    expect(a.hourly[0]!.ms).toBeLessThanOrEqual(NOW.getTime());
  });
  it("marks old forecasts stale with low confidence", () => {
    const f = syntheticForecast(LDH, new Date(NOW.getTime() - 8 * 3600_000), 2);
    const a = assess(f, "wheat", NOW);
    expect(a.confidence).toBe("LOW");
    expect(a.staleWarning).toMatch(/hours old/);
  });
  it("throws when the forecast has run out", () => {
    expect(() => assess(syntheticForecast(LDH, NOW, 2), "wheat", new Date("2026-12-30T00:00:00+05:30"))).toThrow("FORECAST_EXPIRED");
  });
  it("always labels thresholds as SAMPLE", () => {
    expect(assess(syntheticForecast(LDH, NOW, 2), "wheat", NOW).thresholdsStatus).toBe("SAMPLE");
  });
});

describe("weather parsing", () => {
  const body = (lat: number) => ({
    latitude: lat, longitude: 75.8,
    hourly: {
      time: ["2026-12-19T00:00", "2026-12-19T01:00", "2026-12-19T02:00"],
      temperature_2m: [8.1, null, 6.4], relative_humidity_2m: [80, 82, 85], wind_speed_10m: [3, 4, 5],
    },
  });
  it("parses IST timestamps and skips null temperatures", () => {
    const [f] = parseOpenMeteo(body(30.9), "2026-12-19T00:00:00Z");
    expect(f!.hours).toHaveLength(2);
    expect(f!.hours[0]!.ms).toBe(Date.parse("2026-12-18T18:30:00Z")); // 00:00 IST
    expect(f!.hours[0]!.t).toBe("2026-12-19T00:00+05:30");
  });
  it("handles multi-location responses (array)", () => {
    expect(parseOpenMeteo([body(30.9), body(28.6)], "x")).toHaveLength(2);
  });
  it("rejects a response with no hourly data", () => {
    expect(() => parseOpenMeteo({ latitude: 1, longitude: 1 }, "x")).toThrow("WEATHER_BAD_RESPONSE");
  });
  it("formats IST dates", () => {
    expect(istDateString(new Date("2026-12-19T20:00:00Z"))).toBe("2026-12-20"); // 01:30 IST next day
  });
});

describe("reference data", () => {
  it("covers every state and union territory with at least one district", () => {
    for (const s of STATES) expect(DISTRICTS.some((d) => d.state === s.code), s.code).toBe(true);
    expect(STATES).toHaveLength(36);
  });
  it("keeps district coordinates inside India's bounding box", () => {
    for (const d of DISTRICTS) {
      expect(d.lat).toBeGreaterThan(6); expect(d.lat).toBeLessThan(38);
      expect(d.lon).toBeGreaterThan(68); expect(d.lon).toBeLessThan(98);
    }
  });
  it("has unique district codes inside each state", () => {
    const keys = DISTRICTS.map((d) => `${d.state}#${d.code}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("finds the nearest district", () => {
    const { district, km } = nearestDistrict(30.91, 75.85);
    expect(district.code).toBe("LDH");
    expect(km).toBeLessThan(5);
  });
  it("offers crops for a state, falling back to all crops", () => {
    expect(cropsForState("PB").length).toBeGreaterThan(0);
    expect(cropsForState("LD").length).toBeGreaterThan(0);
  });
  it("returns advice only where text exists, and flags it as sample", () => {
    const a = getAdvice("wheat", "PB", "en");
    expect(a?.reviewStatus).toBe("SAMPLE");
    expect(a!.steps.length).toBeGreaterThan(0);
    expect(a!.steps.join(" ")).not.toMatch(/MUST BE REVIEWED/);
    expect(getAdvice("rice", "PB", "en")).toBeNull(); // we never invent advice
    expect(getAdvice("wheat", "PB", "hi")!.lang).toBe("hi");
    expect(getAdvice("wheat", "PB", "pa")!.lang).toBe("en"); // honest fallback
  });
});
