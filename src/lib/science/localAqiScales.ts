import type { LocalAqiScales, PollutantSnapshot } from '@/types/aether';

interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

function interpolateIndex(val: number, table: Breakpoint[], maxCap = 500): number {
  const safe = Math.max(0, val);
  for (const bp of table) {
    if (safe <= bp.cHigh) {
      return Math.round(((bp.iHigh - bp.iLow) / Math.max(0.001, bp.cHigh - bp.cLow)) * (safe - bp.cLow) + bp.iLow);
    }
  }
  return maxCap;
}

// India NAQI PM2.5 breakpoints
const INDIA_PM25: Breakpoint[] = [
  { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
  { cLow: 31, cHigh: 60, iLow: 51, iHigh: 100 },
  { cLow: 61, cHigh: 90, iLow: 101, iHigh: 200 },
  { cLow: 91, cHigh: 120, iLow: 201, iHigh: 300 },
  { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400 },
  { cLow: 251, cHigh: 500, iLow: 401, iHigh: 500 },
];

// China HJ 633-2012 PM2.5 breakpoints
const CHINA_PM25: Breakpoint[] = [
  { cLow: 0, cHigh: 35, iLow: 0, iHigh: 50 },
  { cLow: 36, cHigh: 75, iLow: 51, iHigh: 100 },
  { cLow: 76, cHigh: 115, iLow: 101, iHigh: 150 },
  { cLow: 116, cHigh: 150, iLow: 151, iHigh: 200 },
  { cLow: 151, cHigh: 250, iLow: 201, iHigh: 300 },
  { cLow: 251, cHigh: 500, iLow: 301, iHigh: 500 },
];

// UK DAQI (1-10) PM2.5 thresholds
function computeUkDaqi(pm25: number): number {
  const thresholds = [11, 23, 35, 41, 47, 53, 58, 64, 70];
  let band = 1;
  for (const t of thresholds) {
    if (pm25 > t) band++;
  }
  return Math.min(10, band);
}

function classifyIndiaNaqi(val: number): string {
  if (val <= 50) return 'Good';
  if (val <= 100) return 'Satisfactory';
  if (val <= 200) return 'Moderate';
  if (val <= 300) return 'Poor';
  if (val <= 400) return 'Very Poor';
  return 'Severe';
}

function classifyUkDaqi(val: number): string {
  if (val <= 3) return 'Low';
  if (val <= 6) return 'Moderate';
  if (val <= 9) return 'High';
  return 'Very High';
}

function classifyEuEaqi(val: number): string {
  if (val <= 20) return 'Good';
  if (val <= 40) return 'Fair';
  if (val <= 60) return 'Moderate';
  if (val <= 80) return 'Poor';
  if (val <= 100) return 'Very Poor';
  return 'Extremely Poor';
}

const EU_COUNTRIES = new Set([
  'DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'AT', 'PL', 'SE', 'DK', 'FI', 'PT', 'GR', 'IE', 'CZ', 'RO', 'HU',
]);

export function computeLocalAqiScales(params: {
  pollutants: PollutantSnapshot;
  usEpaAqi: number;
  europeanEaqi: number;
  countryCode?: string;
}): LocalAqiScales {
  const { pollutants, usEpaAqi, europeanEaqi, countryCode } = params;
  const indiaNaqi = Math.max(
    interpolateIndex(pollutants.pm25, INDIA_PM25),
    Math.round((pollutants.pm10 / 100) * 100)
  );
  const chinaAqi = interpolateIndex(pollutants.pm25, CHINA_PM25);
  const ukDaqi = computeUkDaqi(pollutants.pm25);

  const cc = countryCode?.toUpperCase();
  if (cc === 'IN') {
    return {
      primaryLocalStandardName: 'India NAQI',
      primaryLocalValue: indiaNaqi,
      primaryLocalCategory: classifyIndiaNaqi(indiaNaqi),
      usEpaAqi,
      europeanEaqi,
      indiaNaqi,
      chinaAqi,
      ukDaqi,
    };
  }
  if (cc === 'GB') {
    return {
      primaryLocalStandardName: 'UK DAQI (1–10)',
      primaryLocalValue: ukDaqi,
      primaryLocalCategory: classifyUkDaqi(ukDaqi),
      usEpaAqi,
      europeanEaqi,
      indiaNaqi,
      chinaAqi,
      ukDaqi,
    };
  }
  if (cc === 'CN') {
    return {
      primaryLocalStandardName: 'China AQI',
      primaryLocalValue: chinaAqi,
      primaryLocalCategory: chinaAqi <= 50 ? 'Excellent' : chinaAqi <= 100 ? 'Good' : 'Polluted',
      usEpaAqi,
      europeanEaqi,
      indiaNaqi,
      chinaAqi,
      ukDaqi,
    };
  }
  if (cc && EU_COUNTRIES.has(cc)) {
    return {
      primaryLocalStandardName: 'EU EAQI',
      primaryLocalValue: europeanEaqi,
      primaryLocalCategory: classifyEuEaqi(europeanEaqi),
      usEpaAqi,
      europeanEaqi,
      indiaNaqi,
      chinaAqi,
      ukDaqi,
    };
  }

  return {
    primaryLocalStandardName: 'US EPA AQI',
    primaryLocalValue: usEpaAqi,
    primaryLocalCategory: usEpaAqi <= 50 ? 'Good' : usEpaAqi <= 100 ? 'Moderate' : 'Elevated',
    usEpaAqi,
    europeanEaqi,
    indiaNaqi,
    chinaAqi,
    ukDaqi,
  };
}
