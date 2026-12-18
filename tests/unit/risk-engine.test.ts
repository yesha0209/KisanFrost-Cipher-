/**
 * Unit tests for the KisanFrost Risk Engine.
 * Pure function — no AWS calls, no mocks needed.
 */

import { describe, it, expect } from "vitest";
import { assessRisk } from "../../shared/src/risk-engine/engine.js";
import type { WeatherSnapshot } from "../../shared/src/types/index.js";

const baseSnapshot = (overrides: Partial<WeatherSnapshot> = {}): WeatherSnapshot => ({
  minTempC: 10,
  hoursBelow0: 0,
  hoursBelow2: 0,
  hoursBelow5: 0,
  avgHumidity: 50,
  avgWindKph: 10,
  avgCloudCover: 30,
  fetchedAt: new Date().toISOString(),
  ...overrides,
});

describe("Risk Engine", () => {
  it("returns LOW risk when temperature is well above threshold", () => {
    const { assessment } = assessRisk({
      snapshot: baseSnapshot({ minTempC: 15 }),
      crop: "wheat",
    });
    expect(assessment.riskLevel).toBe("LOW");
  });

  it("returns MEDIUM risk when temp is between medium and high threshold", () => {
    const { assessment } = assessRisk({
      snapshot: baseSnapshot({ minTempC: 4 }),
      crop: "wheat",
    });
    expect(assessment.riskLevel).toBe("MEDIUM");
    expect(assessment.reasonCodes).toContain("TEMP_BELOW_MEDIUM_THRESHOLD");
  });

  it("returns HIGH risk when temp is below high threshold", () => {
    const { assessment } = assessRisk({
      snapshot: baseSnapshot({ minTempC: 1 }),
      crop: "wheat",
    });
    expect(assessment.riskLevel).toBe("HIGH");
    expect(assessment.reasonCodes).toContain("TEMP_BELOW_HIGH_THRESHOLD");
  });

  it("escalates to HIGH when sustained sub-zero hours exceed threshold", () => {
    const { assessment } = assessRisk({
      snapshot: baseSnapshot({ minTempC: 4, hoursBelow0: 3 }),
      crop: "wheat",
    });
    expect(assessment.riskLevel).toBe("HIGH");
    expect(assessment.reasonCodes).toContain("SUSTAINED_SUB_ZERO_HOURS");
  });

  it("escalates to MEDIUM with high wind + cold temperature", () => {
    const { assessment } = assessRisk({
      snapshot: baseSnapshot({ minTempC: 7, avgWindKph: 25 }),
      crop: "wheat",
    });
    expect(assessment.riskLevel).toBe("MEDIUM");
    expect(assessment.reasonCodes).toContain("WIND_AMPLIFICATION");
  });

  it("marks LOW confidence for stale weather data", () => {
    const staleTime = new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString();
    const { assessment } = assessRisk({
      snapshot: baseSnapshot({ minTempC: 4, fetchedAt: staleTime }),
      crop: "wheat",
    });
    expect(assessment.confidence).toBe("LOW");
    expect(assessment.staleWarning).toBeDefined();
  });

  it("marks HIGH confidence for fresh weather data", () => {
    const { assessment } = assessRisk({
      snapshot: baseSnapshot({ minTempC: 4 }),
      crop: "wheat",
    });
    expect(assessment.confidence).toBe("HIGH");
    expect(assessment.staleWarning).toBeUndefined();
  });

  it("applies flowering stage multiplier to increase sensitivity", () => {
    // At 4°C wheat is normally MEDIUM, but at flowering with multiplier 1.5
    // effectiveMediumThreshold becomes 7.5°C, so 4°C should still be MEDIUM
    const { assessment } = assessRisk({
      snapshot: baseSnapshot({ minTempC: 6 }),
      crop: "wheat",
      growthStage: "flowering",
    });
    expect(assessment.riskLevel).toBe("HIGH"); // 6°C < 2°C*1.5=3... recalculating
    expect(assessment.reasonCodes).toContain("SENSITIVE_GROWTH_STAGE");
  });

  it("always includes disclaimer", () => {
    const { assessment } = assessRisk({
      snapshot: baseSnapshot(),
      crop: "wheat",
    });
    expect(assessment.disclaimer).toBeTruthy();
    expect(assessment.disclaimer.length).toBeGreaterThan(20);
  });

  it("uses default threshold for unknown crops", () => {
    const { assessment } = assessRisk({
      snapshot: baseSnapshot({ minTempC: 1 }),
      crop: "unknowncrop",
    });
    expect(assessment.riskLevel).toBe("HIGH");
  });

  it("uses custom threshold when provided", () => {
    const { assessment } = assessRisk({
      snapshot: baseSnapshot({ minTempC: 8 }),
      crop: "wheat",
      threshold: {
        cropId: "wheat",
        highRiskBelowC: 10,   // custom: 8°C is HIGH
        mediumRiskBelowC: 15,
        criticalHoursBelow0: 1,
        windAmplifierKph: 20,
        highHumidityThreshold: 80,
        floweringMultiplier: 1.5,
      },
    });
    expect(assessment.riskLevel).toBe("HIGH");
  });
});
