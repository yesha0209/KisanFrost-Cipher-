// KisanFrost API client
// Live API deployed at ap-southeast-2

export const API_BASE = 'https://7da7gamqae.execute-api.ap-southeast-2.amazonaws.com/dev';

export interface RiskResponse {
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  minTemperatureC: number;
  maxTemperatureC: number;
  forecastWindow: string;
  reasonCodes: string[];
  confidence: string;
  dataAsOf: string;
  avgHumidity: number;
  avgWindKph: number;
  hoursBelow0: number;
  hoursBelow5: number;
  temps24h: number[];
  state: string;
  district: string;
  crop: string;
  disclaimer: string;
}

export async function getRisk(state: string, district: string, crop: string): Promise<RiskResponse> {
  const res = await fetch(`${API_BASE}/v1/risk?state=${state}&district=${district}&crop=${crop}`);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  const json = await res.json();
  return json.data;
}

export async function getHealth() {
  const res = await fetch(`${API_BASE}/v1/health`);
  return res.json();
}

export async function getStates() {
  const res = await fetch(`${API_BASE}/v1/metadata/states`);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}

export async function subscribe(payload: {
  name: string;
  email: string;
  state: string;
  district: string;
  crop: string;
  language: string;
  consent: true;
}) {
  const res = await fetch(`${API_BASE}/v1/subscriptions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}
