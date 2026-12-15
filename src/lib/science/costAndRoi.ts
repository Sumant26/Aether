import type { CostAndRoiBreakdown } from '@/types/aether';

/**
 * Estimates municipal intervention budgets, AQLI-based life expectancy gains
 * (~0.098 years per 1 µg/m³ sustained PM2.5 reduction), and healthcare/productivity ROI.
 */
export function calculateCostAndRoi(params: {
  plantableTrees: number;
  currentPm25: number;
  targetPm25ReductionFraction: number;
  analysisAreaKm2: number;
  population?: number;
}): CostAndRoiBreakdown {
  const {
    plantableTrees,
    currentPm25,
    targetPm25ReductionFraction,
    analysisAreaKm2,
    population = Math.round(analysisAreaKm2 * 3800),
  } = params;

  // ~$24 per native tree including pit prep + 3-year drip watering & survival audit
  const estimatedTreeProgramUsd = Math.round(plantableTrees * 24);

  // Scaled municipal clean-transit + dust control + industrial scrubber co-funding
  const estimatedTransitAndIndustryUsd = Math.round(
    Math.max(1_500_000, analysisAreaKm2 * 185_000)
  );
  const totalInterventionBudgetUsd = estimatedTreeProgramUsd + estimatedTransitAndIndustryUsd;

  // Sustained PM2.5 drop (bounded so clean cities don't drop below 4 µg/m³)
  const effectivePm25Drop = Math.max(
    0,
    Math.min(currentPm25 - 4, currentPm25 * targetPm25ReductionFraction)
  );

  // AQLI benchmark: 10 µg/m³ reduction ≈ +0.98 life-years
  const estimatedLifeYearsGainedPerResident =
    Math.round(effectivePm25Drop * 0.098 * 100) / 100;

  // Conservative avoided healthcare/absenteeism value (~$65 per µg/m³ per resident/year scaled)
  const safePop = Math.max(25_000, Math.min(population, 8_000_000));
  const estimatedAnnualHealthSavingsUsd = Math.round(
    safePop * effectivePm25Drop * 14
  );

  const paybackYearsEstimate =
    estimatedAnnualHealthSavingsUsd > 0
      ? Math.max(0.1, Math.round((totalInterventionBudgetUsd / estimatedAnnualHealthSavingsUsd) * 10) / 10)
      : 10;

  return {
    estimatedTreeProgramUsd,
    estimatedTransitAndIndustryUsd,
    totalInterventionBudgetUsd,
    estimatedLifeYearsGainedPerResident,
    estimatedAnnualHealthSavingsUsd,
    paybackYearsEstimate,
    methodologyNote:
      'Tree budget includes 3-year survival watering (~$24/tree). Life-expectancy gain uses the UChicago AQLI benchmark (0.098 yrs per 1 µg/m³ PM2.5 drop).',
  };
}
