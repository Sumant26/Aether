import type {
  AnnualAqiPoint,
  ClimateZone,
  SimulationParams,
  SourceAttributionItem,
} from '@/types/aether';
import { computeUsAqiFromPollutants } from './aqi';

/**
 * Computes linear regression slope & intercept over historical annual points
 * to project Business-As-Usual (BAU) AQI curves with damped asymptotic drift
 * and realistic confidence bounds.
 */
export function projectFutureAqi(
  historical: AnnualAqiPoint[],
  targetYears: number[],
  growthPressureFactor = 1.0
): AnnualAqiPoint[] {
  if (historical.length === 0) return [];

  const n = historical.length;
  const xs = historical.map((p) => p.year);
  const ys = historical.map((p) => p.avgPm25);

  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;

  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const dx = (xs[i] ?? meanX) - meanX;
    const dy = (ys[i] ?? meanY) - meanY;
    num += dx * dy;
    den += dx * dx;
  }

  const rawSlope = den > 0 ? num / den : 0;
  // Dampen extreme slopes so multi-year projections remain physically plausible
  const dampedSlope = Math.max(-2.5, Math.min(2.5, rawSlope * growthPressureFactor));
  const lastPoint = historical[n - 1]!;
  const baseYear = lastPoint.year;
  const basePm25 = lastPoint.avgPm25;

  return targetYears.map((year) => {
    const horizon = Math.max(1, year - baseYear);
    // Slight logarithmic damping over long horizons
    const projectedPm25 = Math.max(
      3,
      Math.round((basePm25 + dampedSlope * Math.pow(horizon, 0.85)) * 10) / 10
    );

    const { usAqi } = computeUsAqiFromPollutants({
      pm25: projectedPm25,
      pm10: projectedPm25 * 1.85,
      no2: 24,
      so2: 10,
      o3: 55,
      co: 450,
    });

    const uncertainty = Math.round(6 + horizon * 2.2);

    return {
      year,
      avgAqi: usAqi,
      avgPm25: projectedPm25,
      peakAqi: Math.min(500, Math.round(usAqi * 1.45)),
      minAqi: Math.max(5, Math.round(usAqi * 0.55)),
      dataType: 'projected-bau',
      confidenceInterval: [Math.max(5, usAqi - uncertainty), Math.min(500, usAqi + uncertainty)],
    };
  });
}

/**
 * Applies interactive "What-If" policy & ecological interventions onto a BAU series.
 * Models:
 * - Tree canopy maturity ramp-up (takes ~8 years for full PM2.5 deposition benefit, capped scientifically)
 * - EV & transport cuts
 * - Industrial scrubbers & clean power
 * - Clean cooking & agricultural/waste burning bans
 * - Dust suppression
 */
export function simulateInterventionSeries(
  bauSeries: AnnualAqiPoint[],
  params: SimulationParams,
  analysisAreaKm2: number,
  baseYear: number
): AnnualAqiPoint[] {
  const safeArea = Math.max(1, analysisAreaKm2);
  // Scientific cap: dense urban & peri-urban canopy + roadside vegetative barriers
  // cap around ~9% area-wide PM2.5 reduction at high density (~4,500+ trees/km²).
  const treeDensityPerKm2 = params.treesToPlant / safeArea;
  const maxTreeReduction = Math.min(0.09, (treeDensityPerKm2 / 4500) * 0.09);

  const evReduction = (params.evAdoptionPercent / 100) * 0.24;
  const industryReduction = (params.industrialScrubberPercent / 100) * 0.26;
  const wasteCookingReduction = (params.cleanCookingAndWasteBanPercent / 100) * 0.22;
  const dustReduction = (params.dustControlPercent / 100) * 0.12;

  return bauSeries.map((point) => {
    const yearsElapsed = Math.max(1, point.year - baseYear);
    // Saplings scale up slowly (sigmoid/linear ramp to 1.0 over 8 years)
    const treeMaturityFactor = Math.min(1, yearsElapsed / 8);
    // Policy & tech measures ramp up faster (over 4 years)
    const policyRampFactor = Math.min(1, yearsElapsed / 4);

    const combinedReduction = Math.min(
      0.82,
      maxTreeReduction * treeMaturityFactor +
        (evReduction + industryReduction + wasteCookingReduction + dustReduction) * policyRampFactor
    );

    const simPm25 = Math.max(3, Math.round(point.avgPm25 * (1 - combinedReduction) * 10) / 10);
    const { usAqi } = computeUsAqiFromPollutants({
      pm25: simPm25,
      pm10: simPm25 * 1.7,
      no2: Math.max(5, 24 * (1 - evReduction * 1.5 * policyRampFactor)),
      so2: Math.max(2, 10 * (1 - industryReduction * 1.8 * policyRampFactor)),
      o3: Math.max(20, 55 * (1 - (evReduction * 0.5 + maxTreeReduction * 0.8))),
      co: 380,
    });

    return {
      ...point,
      avgAqi: usAqi,
      avgPm25: simPm25,
      peakAqi: Math.min(500, Math.round(usAqi * 1.35)),
      minAqi: Math.max(5, Math.round(usAqi * 0.55)),
      dataType: 'projected-intervention',
    };
  });
}

export function computeTrendSummary(historical: AnnualAqiPoint[]): {
  percentChange5Year: number;
  trendDirection: 'improving' | 'worsening' | 'stable';
} {
  if (historical.length < 2) {
    return { percentChange5Year: 0, trendDirection: 'stable' };
  }
  const first = historical[0]!;
  const last = historical[historical.length - 1]!;
  const change = first.avgAqi > 0 ? ((last.avgAqi - first.avgAqi) / first.avgAqi) * 100 : 0;
  const rounded = Math.round(change * 10) / 10;

  if (rounded <= -4) return { percentChange5Year: rounded, trendDirection: 'improving' };
  if (rounded >= 4) return { percentChange5Year: rounded, trendDirection: 'worsening' };
  return { percentChange5Year: rounded, trendDirection: 'stable' };
}

/**
 * Generates location-specific explanations of what affected multi-year AQI
 * and concrete interventions that bend the future curve.
 */
export function buildHistoricalDriversAndActions(params: {
  locationName: string;
  annualSeries: AnnualAqiPoint[];
  percentChange5Year: number;
  trendDirection: 'improving' | 'worsening' | 'stable';
  worstSeason: string;
  climateZone: ClimateZone;
  inversionRisk: 'low' | 'moderate' | 'high';
  windSpeedKmh: number;
  windCardinal: string;
  sources: SourceAttributionItem[];
  plantableTrees: number;
  plantableHectares: number;
  topSpeciesNames: string[];
  projected2035BauAqi: number;
  projected2035ActionAqi: number;
}): {
  affectedByFactors: string[];
  whatWeCanDoSummary: string[];
} {
  const sortedByAqi = [...params.annualSeries].sort((a, b) => a.avgAqi - b.avgAqi);
  const cleanest = sortedByAqi[0];
  const dirtiest = sortedByAqi[sortedByAqi.length - 1];
  const firstYear = params.annualSeries[0]?.year;
  const lastYear = params.annualSeries[params.annualSeries.length - 1]?.year;

  const trendPhrase =
    params.trendDirection === 'improving'
      ? `improved by ${Math.abs(params.percentChange5Year)}%`
      : params.trendDirection === 'worsening'
        ? `worsened by ${Math.abs(params.percentChange5Year)}%`
        : `stayed roughly flat (${params.percentChange5Year > 0 ? '+' : ''}${params.percentChange5Year}%)`;

  const affectedByFactors: string[] = [];

  if (firstYear && lastYear && cleanest && dirtiest) {
    affectedByFactors.push(
      `From ${firstYear} to ${lastYear}, annual AQI in ${params.locationName} ${trendPhrase} (cleanest year: ${cleanest.year} at ${cleanest.avgAqi} AQI; peak year: ${dirtiest.year} at ${dirtiest.avgAqi} AQI).`
    );
  }

  for (const src of params.sources.slice(0, 2)) {
    affectedByFactors.push(`${src.category} (~${src.sharePercent}% share): ${src.explanation}`);
  }

  affectedByFactors.push(
    `Seasonal & weather trapping: ${params.worstSeason}. ${params.climateZone} conditions with ${params.windSpeedKmh} km/h ${params.windCardinal} winds give ${params.inversionRisk} inversion trapping risk.`
  );

  const topCategory = params.sources[0]?.category;
  const primaryLever =
    topCategory === 'Vehicular Traffic & Transport'
      ? 'Electrify buses, 2/3-wheelers, and freight corridors while expanding low-emission transit zones.'
      : topCategory === 'Industrial & Power Generation'
        ? 'Mandate continuous stack telemetry, SO₂/particulate scrubbers, and clean industrial heat.'
        : topCategory === 'Construction & Road Dust'
          ? 'Enforce mechanized road sweeping, covered haulage, and vegetative dust buffers on bare soil.'
          : topCategory === 'Agriculture & Biomass Burning'
            ? 'Replace crop/waste burning with residue mulching, clean cooking fuels, and burn-ban enforcement.'
            : 'Target clean household energy, transit electrification, and upwind emission controls together.';

  const speciesText =
    params.topSpeciesNames.length > 0 ? ` (${params.topSpeciesNames.slice(0, 2).join(', ')})` : '';
  const aqiDrop = Math.max(0, params.projected2035BauAqi - params.projected2035ActionAqi);

  const whatWeCanDoSummary: string[] = [
    `Cut the #1 emission driver (${topCategory ?? 'local combustion'}): ${primaryLever}`,
    `Plant up to ${params.plantableTrees.toLocaleString()} climate-matched native trees${speciesText} across ${params.plantableHectares.toLocaleString()} ha of roadside, school, and upwind buffer zones.`,
    aqiDrop > 0
      ? `Combined action bends ${params.locationName}'s 2035 outlook from ${params.projected2035BauAqi} AQI down to ${params.projected2035ActionAqi} AQI (−${aqiDrop} pts).`
      : `Sustain clean-air safeguards, continuous stack/traffic controls, and mature canopy protection to keep ${params.locationName} in the Good band as the city grows.`,
  ];

  return { affectedByFactors, whatWeCanDoSummary };
}
