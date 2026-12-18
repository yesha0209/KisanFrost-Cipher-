/**
 * Crop-specific frost risk thresholds.
 * These are loaded from DynamoDB at runtime (editable by Officers).
 * This file defines the TypeScript shape and default fallback values only.
 * SAMPLE data — must be reviewed by agriculture domain experts before production.
 */

export interface CropThreshold {
  cropId: string;
  // Temperature thresholds (°C) for each risk level
  highRiskBelowC: number;      // temp below this = HIGH risk
  mediumRiskBelowC: number;    // temp below this = MEDIUM risk
  // Hours below 0°C that trigger HIGH risk regardless of average
  criticalHoursBelow0: number;
  // Wind speed (kph) that amplifies risk
  windAmplifierKph: number;
  // Humidity threshold (%) that increases ice crystal formation risk
  highHumidityThreshold: number;
  // Growth stage sensitivity multiplier (1.0 = normal, 1.5 = more sensitive)
  floweringMultiplier: number;
}

// Fallback defaults used if DynamoDB is unavailable
export const DEFAULT_THRESHOLDS: Record<string, CropThreshold> = {
  wheat: {
    cropId: "wheat",
    highRiskBelowC: 2,
    mediumRiskBelowC: 5,
    criticalHoursBelow0: 2,
    windAmplifierKph: 20,
    highHumidityThreshold: 80,
    floweringMultiplier: 1.5,
  },
  mustard: {
    cropId: "mustard",
    highRiskBelowC: 3,
    mediumRiskBelowC: 6,
    criticalHoursBelow0: 1,
    windAmplifierKph: 15,
    highHumidityThreshold: 75,
    floweringMultiplier: 1.8,
  },
  potato: {
    cropId: "potato",
    highRiskBelowC: 0,
    mediumRiskBelowC: 3,
    criticalHoursBelow0: 1,
    windAmplifierKph: 10,
    highHumidityThreshold: 85,
    floweringMultiplier: 1.2,
  },
  tomato: {
    cropId: "tomato",
    highRiskBelowC: 2,
    mediumRiskBelowC: 7,
    criticalHoursBelow0: 1,
    windAmplifierKph: 15,
    highHumidityThreshold: 80,
    floweringMultiplier: 1.6,
  },
  rice: {
    cropId: "rice",
    highRiskBelowC: 10,
    mediumRiskBelowC: 15,
    criticalHoursBelow0: 1,
    windAmplifierKph: 20,
    highHumidityThreshold: 70,
    floweringMultiplier: 2.0,
  },
  sugarcane: {
    cropId: "sugarcane",
    highRiskBelowC: 0,
    mediumRiskBelowC: 5,
    criticalHoursBelow0: 2,
    windAmplifierKph: 25,
    highHumidityThreshold: 80,
    floweringMultiplier: 1.3,
  },
  default: {
    cropId: "default",
    highRiskBelowC: 2,
    mediumRiskBelowC: 5,
    criticalHoursBelow0: 2,
    windAmplifierKph: 20,
    highHumidityThreshold: 80,
    floweringMultiplier: 1.0,
  },
};
