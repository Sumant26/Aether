import type { AnnualAqiPoint, SimulationParams } from '@/types/aether';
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
  // Scientific cap: urban trees alone typically cap around 6-8% area-wide PM2.5 reduction
  // even at high density (~2,000+ mature trees/km²).
  const treeDensityPerKm2 = params.treesToPlant / safeArea;
  const maxTreeReduction = Math.min(0.08, (treeDensityPerKm2 / 3000) * 0.08);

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
