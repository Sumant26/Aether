import { describe, expect, it } from 'vitest';
import { calculateCostAndRoi } from '@/lib/science/costAndRoi';
import { computeLocalAqiScales } from '@/lib/science/localAqiScales';

describe('Local AQI Scales & Cost/Health ROI', () => {
  it('computes India NAQI, UK DAQI, China AQI, EU EAQI, and selects primary standard by country', () => {
    const sample = { pm25: 45, pm10: 85, no2: 24, so2: 8, o3: 55, co: 400 };

    const india = computeLocalAqiScales({
      pollutants: sample,
      usEpaAqi: 124,
      europeanEaqi: 52,
      countryCode: 'IN',
    });
    expect(india.primaryLocalStandardName).toBe('India NAQI');
    expect(india.indiaNaqi).toBeGreaterThan(50);

    const uk = computeLocalAqiScales({
      pollutants: sample,
      usEpaAqi: 124,
      europeanEaqi: 52,
      countryCode: 'GB',
    });
    expect(uk.primaryLocalStandardName).toBe('UK DAQI (1–10)');
    expect(uk.ukDaqi).toBeGreaterThanOrEqual(5);
    expect(uk.ukDaqi).toBeLessThanOrEqual(10);

    const de = computeLocalAqiScales({
      pollutants: sample,
      usEpaAqi: 124,
      europeanEaqi: 52,
      countryCode: 'DE',
    });
    expect(de.primaryLocalStandardName).toBe('EU EAQI');
  });

  it('computes AQLI life-years gained and intervention budget/ROI', () => {
    const roi = calculateCostAndRoi({
      plantableTrees: 100_000,
      currentPm25: 55,
      targetPm25ReductionFraction: 0.45,
      analysisAreaKm2: 78.5,
      population: 1_500_000,
    });

    expect(roi.estimatedTreeProgramUsd).toBe(2_400_000);
    expect(roi.totalInterventionBudgetUsd).toBeGreaterThan(roi.estimatedTreeProgramUsd);
    expect(roi.estimatedLifeYearsGainedPerResident).toBeGreaterThan(2);
    expect(roi.estimatedAnnualHealthSavingsUsd).toBeGreaterThan(0);
    expect(roi.paybackYearsEstimate).toBeGreaterThan(0);
  });
});
