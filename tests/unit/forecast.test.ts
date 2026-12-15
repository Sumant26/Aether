import { describe, expect, it } from 'vitest';
import {
  computeTrendSummary,
  projectFutureAqi,
  simulateInterventionSeries,
} from '@/lib/science/forecast';
import type { AnnualAqiPoint } from '@/types/aether';

const SAMPLE_HISTORY: AnnualAqiPoint[] = [
  { year: 2021, avgAqi: 120, avgPm25: 44, peakAqi: 190, minAqi: 60, dataType: 'historical-reanalysis' },
  { year: 2022, avgAqi: 124, avgPm25: 46, peakAqi: 195, minAqi: 62, dataType: 'historical-reanalysis' },
  { year: 2023, avgAqi: 128, avgPm25: 48, peakAqi: 200, minAqi: 65, dataType: 'historical-observed' },
  { year: 2024, avgAqi: 132, avgPm25: 50, peakAqi: 210, minAqi: 68, dataType: 'historical-observed' },
  { year: 2025, avgAqi: 136, avgPm25: 52, peakAqi: 220, minAqi: 70, dataType: 'historical-observed' },
];

describe('Forecasting and What-If Simulator', () => {
  it('computes worsening trend summary accurately', () => {
    const summary = computeTrendSummary(SAMPLE_HISTORY);
    expect(summary.trendDirection).toBe('worsening');
    expect(summary.percentChange5Year).toBeGreaterThan(10);
  });

  it('projects BAU future AQI rising when historical PM2.5 rises', () => {
    const bau = projectFutureAqi(SAMPLE_HISTORY, [2026, 2030, 2035]);
    expect(bau).toHaveLength(3);
    expect(bau[2]!.avgPm25).toBeGreaterThan(SAMPLE_HISTORY[4]!.avgPm25);
    expect(bau[0]!.confidenceInterval).toBeDefined();
  });

  it('reduces projected AQI significantly when interventions are applied', () => {
    const bau = projectFutureAqi(SAMPLE_HISTORY, [2027, 2030, 2035]);
    const sim = simulateInterventionSeries(
      bau,
      {
        treesToPlant: 50_000,
        evAdoptionPercent: 70,
        industrialScrubberPercent: 75,
        cleanCookingAndWasteBanPercent: 80,
        dustControlPercent: 60,
      },
      78,
      2025
    );

    expect(sim).toHaveLength(3);
    expect(sim[2]!.avgAqi).toBeLessThan(bau[2]!.avgAqi);
    expect(sim[2]!.dataType).toBe('projected-intervention');
  });
});
