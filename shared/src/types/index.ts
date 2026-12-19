// ─── Core Domain Types ────────────────────────────────────────────────────────

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";
export type SubscriptionStatus = "PENDING" | "ACTIVE" | "UNSUBSCRIBED" | "ERASED";
export type GuidanceStatus = "DRAFT" | "APPROVED" | "RETIRED";
export type Language =
  | "en" | "hi" | "pa" | "mr" | "bn" | "gu" | "ta" | "te" | "kn";

export const SUPPORTED_LANGUAGES: Language[] = [
  "en", "hi", "pa", "mr", "bn", "gu", "ta", "te", "kn"
];

export const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  hi: "हिंदी",
  pa: "ਪੰਜਾਬੀ",
  mr: "मराठी",
  bn: "বাংলা",
  gu: "ગુજરાતી",
  ta: "தமிழ்",
  te: "తెలుగు",
  kn: "ಕನ್ನಡ"
};

// ─── Subscriber ───────────────────────────────────────────────────────────────

export interface Subscriber {
  id: string;
  name: string;             // encrypted at rest
  email: string;            // encrypted at rest
  emailHash: string;        // SHA-256 for duplicate detection
  state: string;
  district: string;
  village: string;
  crop: string;
  language: Language;
  status: SubscriptionStatus;
  cognitoSub?: string;
  createdAt: string;        // ISO-8601
  updatedAt: string;
  consentVersion: string;
  consentTimestamp: string;
  consentIpHash: string;    // hashed+salted IP
}

// ─── Field (farmer's individual crop field) ───────────────────────────────────

export interface Field {
  fieldId: string;
  subscriberId: string;
  state: string;
  district: string;
  village: string;
  crop: string;
  growthStage?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Preferences ──────────────────────────────────────────────────────────────

export interface AlertPreferences {
  alertLevels: RiskLevel[];   // which risk levels trigger an alert
  alertTime?: string;          // "HH:MM" IST preferred delivery time
  pausedUntil?: string;        // ISO-8601, alerts paused until this date
}

// ─── Risk ─────────────────────────────────────────────────────────────────────

export interface RiskAssessment {
  riskLevel: RiskLevel;
  minTemperatureC: number;
  forecastWindow: string;        // e.g. "next 24 hours"
  reasonCodes: string[];         // e.g. ["TEMP_BELOW_THRESHOLD","HIGH_WIND"]
  confidence: "HIGH" | "LOW";   // LOW if data is stale (>6 hours)
  dataAsOf: string;              // ISO-8601
  staleWarning?: string;
  inputSnapshot: WeatherSnapshot;
  disclaimer: string;
}

export interface WeatherSnapshot {
  minTempC: number;
  hoursBelow0: number;
  hoursBelow2: number;
  hoursBelow5: number;
  avgHumidity: number;
  avgWindKph: number;
  avgCloudCover: number;
  fetchedAt: string;
}

// ─── Guidance ─────────────────────────────────────────────────────────────────

export interface Guidance {
  id: string;
  crop: string;
  state: string;              // "ALL" for national guidance
  version: number;
  status: GuidanceStatus;
  templateEn: string;         // approved English template
  templateHi: string;         // approved Hindi template
  sourceCitation: string;
  effectiveFrom: string;
  effectiveTo?: string;
  createdBy: string;
  reviewedBy?: string;
  approvedAt?: string;
}

// ─── Advisory Text ────────────────────────────────────────────────────────────

export interface AdvisoryText {
  crop: string;
  state: string;
  riskLevel: RiskLevel;
  language: Language;
  guidanceVersion: number;
  text: string;
  generatedBy: "BEDROCK" | "FALLBACK_TEMPLATE";
  modelId?: string;
  generatedAt: string;
}

// ─── Alert ────────────────────────────────────────────────────────────────────

export interface Alert {
  alertId: string;
  subscriberId: string;
  date: string;               // yyyy-MM-dd
  riskLevel: RiskLevel;
  crop: string;
  state: string;
  district: string;
  deliveryStatus: "QUEUED" | "SENT" | "BOUNCED" | "FAILED";
  sesMessageId?: string;
  sentAt?: string;
  errorMessage?: string;
}

// ─── Reference Data ───────────────────────────────────────────────────────────

export interface StateInfo {
  code: string;              // e.g. "MH"
  name: string;              // e.g. "Maharashtra"
  defaultLanguage: Language;
}

export interface DistrictInfo {
  stateCode: string;
  districtCode: string;
  name: string;
  lat: number;
  lon: number;
}

export interface CropInfo {
  cropId: string;
  nameEn: string;
  nameLocal: Record<Language, string>;
  states: string[];          // state codes where this crop is valid
  frostSensitivity: "HIGH" | "MEDIUM" | "LOW";
}

// ─── API Response Envelope ────────────────────────────────────────────────────

export interface ApiError {
  error: {
    code: string;
    message: string;
    requestId: string;
  };
}

export interface ApiSuccess<T> {
  data: T;
  requestId: string;
}

// ─── DynamoDB Item Shapes ─────────────────────────────────────────────────────

export interface DynamoItem {
  PK: string;
  SK: string;
  GSI1PK?: string;
  GSI1SK?: string;
  GSI2PK?: string;
  GSI2SK?: string;
  entityType: string;
  ttl?: number;
  [key: string]: unknown;
}
