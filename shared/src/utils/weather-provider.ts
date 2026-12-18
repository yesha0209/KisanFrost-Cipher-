/**
 * WeatherProvider interface with swappable adapters.
 *
 * Default: Open-Meteo (free, no API key, hourly forecast by coordinates).
 * Stub: IMD or any government source — plug in by implementing WeatherProvider.
 */

import type { WeatherSnapshot } from "../types/index.js";

// ─── Interface ────────────────────────────────────────────────────────────────

export interface WeatherProvider {
  name: string;
  fetchForecast(lat: number, lon: number): Promise<WeatherSnapshot>;
}

// ─── Open-Meteo Adapter ───────────────────────────────────────────────────────

export class OpenMeteoAdapter implements WeatherProvider {
  name = "open-meteo";

  async fetchForecast(lat: number, lon: number): Promise<WeatherSnapshot> {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      hourly:
        "temperature_2m,relative_humidity_2m,wind_speed_10m,cloud_cover",
      forecast_days: "2",
      timezone: "Asia/Kolkata",
    });

    const url = `https://api.open-meteo.com/v1/forecast?${params}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });

    if (!res.ok) {
      throw new Error(`Open-Meteo returned ${res.status}: ${res.statusText}`);
    }

    const data = (await res.json()) as OpenMeteoResponse;
    return this.parseSnapshot(data);
  }

  private parseSnapshot(data: OpenMeteoResponse): WeatherSnapshot {
    const temps = data.hourly.temperature_2m;
    const humidity = data.hourly.relative_humidity_2m;
    const wind = data.hourly.wind_speed_10m;
    const cloud = data.hourly.cloud_cover;

    // Look at next 24 hours only
    const next24 = temps.slice(0, 24);
    const minTempC = Math.min(...next24);

    const hoursBelow0 = next24.filter((t) => t < 0).length;
    const hoursBelow2 = next24.filter((t) => t < 2).length;
    const hoursBelow5 = next24.filter((t) => t < 5).length;

    const avg = (arr: number[]) =>
      arr.slice(0, 24).reduce((a, b) => a + b, 0) / Math.min(arr.length, 24);

    return {
      minTempC,
      hoursBelow0,
      hoursBelow2,
      hoursBelow5,
      avgHumidity: avg(humidity),
      avgWindKph: avg(wind),
      avgCloudCover: avg(cloud),
      fetchedAt: new Date().toISOString(),
    };
  }
}

interface OpenMeteoResponse {
  hourly: {
    temperature_2m: number[];
    relative_humidity_2m: number[];
    wind_speed_10m: number[];
    cloud_cover: number[];
  };
}

// ─── IMD Stub Adapter (plug in official government data) ─────────────────────

/**
 * Stub for India Meteorological Department (IMD) or any government API.
 *
 * To use:
 * 1. Obtain API credentials from IMD / data.gov.in
 * 2. Store the API key in AWS Secrets Manager as "kisanfrost/imd-api-key"
 * 3. Implement fetchForecast() to call the IMD API and return a WeatherSnapshot
 * 4. Set env var WEATHER_PROVIDER=imd in Lambda configuration
 * 5. Update getWeatherProvider() below to return this class
 */
export class ImdStubAdapter implements WeatherProvider {
  name = "imd-stub";

  async fetchForecast(_lat: number, _lon: number): Promise<WeatherSnapshot> {
    // TODO: Implement when IMD API credentials are available
    // See https://mausam.imd.gov.in/imd_latest/contents/forecast-api.php
    throw new Error(
      "IMD adapter not yet implemented. Set WEATHER_PROVIDER=open-meteo to use the default."
    );
  }
}

// ─── Factory ─────────────────────────────────────────────────────────────────

export function getWeatherProvider(): WeatherProvider {
  const provider = process.env.WEATHER_PROVIDER ?? "open-meteo";
  switch (provider) {
    case "imd":
      return new ImdStubAdapter();
    case "open-meteo":
    default:
      return new OpenMeteoAdapter();
  }
}
