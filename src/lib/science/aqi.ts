import type { AqiCategory, PollutantSnapshot } from '@/types/aether';

interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

// US EPA 2024 updated PM2.5 & standard pollutant breakpoints
const PM25_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 9.0, iLow: 0, iHigh: 50 },
  { cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
  { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
  { cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200 },
  { cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300 },
  { cLow: 225.5, cHigh: 500.4, iLow: 301, iHigh: 500 },
];

const PM10_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
  { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
  { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
  { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
  { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
  { cLow: 425, cHigh: 604, iLow: 301, iHigh: 500 },
];

// O3 in µg/m³ (approximated to 8-hr ppb: 1 ppb ≈ 1.96 µg/m³)
const O3_UG_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 106, iLow: 0, iHigh: 50 },
  { cLow: 107, cHigh: 137, iLow: 51, iHigh: 100 },
  { cLow: 138, cHigh: 167, iLow: 101, iHigh: 150 },
  { cLow: 168, cHigh: 206, iLow: 151, iHigh: 200 },
  { cLow: 207, cHigh: 392, iLow: 201, iHigh: 300 },
];

// NO2 in µg/m³ (1 ppb ≈ 1.88 µg/m³)
const NO2_UG_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 100, iLow: 0, iHigh: 50 },
  { cLow: 101, cHigh: 188, iLow: 51, iHigh: 100 },
  { cLow: 189, cHigh: 677, iLow: 101, iHigh: 150 },
  { cLow: 678, cHigh: 1220, iLow: 151, iHigh: 200 },
  { cLow: 1221, cHigh: 2348, iLow: 201, iHigh: 300 },
];

function computeSubIndex(concentration: number, breakpoints: Breakpoint[]): number {
  const safeVal = Math.max(0, concentration);
  for (const bp of breakpoints) {
    if (safeVal <= bp.cHigh) {
      const ratio = (bp.iHigh - bp.iLow) / Math.max(0.0001, bp.cHigh - bp.cLow);
      return Math.round(ratio * (safeVal - bp.cLow) + bp.iLow);
    }
  }
  return 500;
}

/**
 * Inverse US EPA breakpoint lookup estimating equivalent PM2.5 (µg/m³) for a given US AQI.
 */
export function estimatePm25FromUsAqi(usAqi: number): number {
  const safeAqi = Math.max(0, Math.min(500, usAqi));
  for (const bp of PM25_BREAKPOINTS) {
    if (safeAqi <= bp.iHigh) {
      const ratio = (bp.cHigh - bp.cLow) / Math.max(1, bp.iHigh - bp.iLow);
      return Math.round((bp.cLow + ratio * (safeAqi - bp.iLow)) * 10) / 10;
    }
  }
  return 500;
}

export function computeUsAqiFromPollutants(pollutants: PollutantSnapshot): {
  usAqi: number;
  dominantPollutant: keyof PollutantSnapshot;
} {
  const subIndices: Record<keyof PollutantSnapshot, number> = {
    pm25: computeSubIndex(Math.round(pollutants.pm25 * 10) / 10, PM25_BREAKPOINTS),
    pm10: computeSubIndex(Math.round(pollutants.pm10), PM10_BREAKPOINTS),
    o3: computeSubIndex(Math.round(pollutants.o3), O3_UG_BREAKPOINTS),
    no2: computeSubIndex(Math.round(pollutants.no2), NO2_UG_BREAKPOINTS),
    so2: Math.min(300, Math.round((pollutants.so2 / 185) * 100)),
    co: Math.min(300, Math.round((pollutants.co / 10000) * 100)),
  };

  let dominantPollutant: keyof PollutantSnapshot = 'pm25';
  let maxAqi = 0;

  (Object.keys(subIndices) as (keyof PollutantSnapshot)[]).forEach((key) => {
    if (subIndices[key] > maxAqi) {
      maxAqi = subIndices[key];
      dominantPollutant = key;
    }
  });

  return { usAqi: maxAqi, dominantPollutant };
}

export function classifyUsAqi(aqi: number): {
  category: AqiCategory;
  colorHex: string;
  healthAdvisory: string;
} {
  if (aqi <= 50) {
    return {
      category: 'Good',
      colorHex: '#10b981',
      healthAdvisory: 'Air quality is satisfactory with minimal health risk for general activity.',
    };
  }
  if (aqi <= 100) {
    return {
      category: 'Moderate',
      colorHex: '#f59e0b',
      healthAdvisory:
        'Acceptable for most people, though unusually sensitive individuals should limit prolonged outdoor exertion.',
    };
  }
  if (aqi <= 150) {
    return {
      category: 'Unhealthy for Sensitive Groups',
      colorHex: '#f97316',
      healthAdvisory:
        'Children, older adults, and people with asthma or heart disease should reduce prolonged outdoor exertion.',
    };
  }
  if (aqi <= 200) {
    return {
      category: 'Unhealthy',
      colorHex: '#ef4444',
      healthAdvisory:
        'Everyone may begin to experience respiratory irritation; wear N95/FFP2 masks outdoors and run indoor HEPA filtration.',
    };
  }
  if (aqi <= 300) {
    return {
      category: 'Very Unhealthy',
      colorHex: '#a855f7',
      healthAdvisory:
        'Health alert: avoid outdoor exercise, keep windows sealed, and purify indoor air continuously.',
    };
  }
  return {
    category: 'Hazardous',
    colorHex: '#881337',
    healthAdvisory:
      'Emergency conditions: stay indoors with active filtration and seek medical care if experiencing breathing difficulty.',
  };
}

/**
 * Rough Berkeley Earth conversion: 22 µg/m³ of PM2.5 for 24h ≈ 1 cigarette/day.
 */
export function computeCigarettesEquivalent(pm25: number): number {
  return Math.round((Math.max(0, pm25) / 22) * 10) / 10;
}

export function degreesToCardinal(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const normalized = ((deg % 360) + 360) % 360;
  return dirs[Math.round(normalized / 45) % 8] ?? 'N';
}

export function computeInversionRisk(
  windSpeedKmh: number,
  elevationMeters = 0,
  humidityPercent = 50
): 'low' | 'moderate' | 'high' {
  if (windSpeedKmh < 7 && (elevationMeters > 400 || humidityPercent > 70)) {
    return 'high';
  }
  if (windSpeedKmh < 12) {
    return 'moderate';
  }
  return 'low';
}
