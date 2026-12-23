import { describe, expect, it } from 'vitest';
import { estimatePm25FromUsAqi } from '@/lib/science/aqi';
import { solveTargetAqiPlan } from '@/lib/science/targetAqiSolver';
import type { LocationAnalysisReport } from '@/types/aether';

const SAMPLE_REPORT = {
  location: { name: 'Delhi', displayName: 'Delhi, India', lat: 28.61, lon: 77.21 },
  currentAqi: {
    usAqi: 185,
    pollutants: { pm25: 105, pm10: 190, no2: 48, so2: 18, o3: 68, co: 850 },
  },
  forecast48h: {
    bestOutdoorWindow: '14:00 → 17:00 UTC (avg ~140 AQI)',
  },
  sourceAttribution: [
    { category: 'Vehicular Traffic & Transport', sharePercent: 38, confidence: 'estimated', explanation: 'Traffic' },
    { category: 'Industrial & Power Generation', sharePercent: 28, confidence: 'estimated', explanation: 'Industry' },
    { category: 'Agriculture & Biomass Burning', sharePercent: 20, confidence: 'estimated', explanation: 'Biomass' },
    { category: 'Construction & Road Dust', sharePercent: 14, confidence: 'estimated', explanation: 'Dust' },
  ],
  treeIntelligence: {
    analysisAreaKm2: 78.5,
    canopyCoverPercent: 16,
    estimatedTreeCount: 330_000,
    nativeRecommendedSpecies: [
      { commonName: 'Neem', scientificName: 'Azadirachta indica' },
      { commonName: 'Peepal', scientificName: 'Ficus religiosa' },
    ],
    requirementAnalysis: {
      realisticPlantableCapacityTrees: 220_000,
      theoreticalTreesToOffsetLocalAnnualPm25Load: 9_500_000,
    },
  },
  otherDetails: { climateZone: 'Humid Subtropical' },
} as unknown as LocationAnalysisReport;

describe('Target AQI Solver', () => {
  it('inverts US EPA AQI breakpoints back to PM2.5 accurately', () => {
    expect(estimatePm25FromUsAqi(50)).toBe(9);
    expect(estimatePm25FromUsAqi(100)).toBe(35.4);
    expect(estimatePm25FromUsAqi(150)).toBe(55.4);
  });

  it('calculates required trees and non-tree actions for a custom AQI -> target AQI', () => {
    const reachablePlan = solveTargetAqiPlan({
      report: SAMPLE_REPORT,
      startingAqi: 140,
      targetAqi: 50,
    });

    expect(reachablePlan.startingAqi).toBe(140);
    expect(reachablePlan.targetAqi).toBe(50);
    expect(reachablePlan.treesNeeded).toBeGreaterThanOrEqual(220_000);
    expect(reachablePlan.treesAloneSufficient).toBe(false);
    expect(reachablePlan.achievedAqiTreesOnly).toBeLessThan(140);
    expect(reachablePlan.achievedAqiWithFullPlan).toBeLessThanOrEqual(55);
    expect(reachablePlan.canReachTarget).toBe(true);
    expect(reachablePlan.actions.some((a) => a.category === 'trees')).toBe(true);
    expect(reachablePlan.actions.some((a) => a.category === 'transport')).toBe(true);
    expect(reachablePlan.actions.some((a) => a.category === 'industry')).toBe(true);
    expect(reachablePlan.requirements.hectaresNeeded).toBeGreaterThan(100);
    expect(reachablePlan.requirements.sensorsNeeded).toBeGreaterThanOrEqual(6);
    expect(reachablePlan.requirements.indoorHepaAch).toBe(5);
    expect(reachablePlan.requirements.costAndRoi.totalInterventionBudgetUsd).toBeGreaterThan(0);

    const extremePlan = solveTargetAqiPlan({
      report: SAMPLE_REPORT,
      startingAqi: 146,
      targetAqi: 5,
    });
    expect(extremePlan.achievedAqiWithFullPlan).toBeLessThan(100);
    expect(extremePlan.canReachTarget).toBe(false);
    expect(extremePlan.extraActionsForRemainingGap.length).toBeGreaterThanOrEqual(2);
  });

  it('handles small reductions and already-clean targets gracefully', () => {
    const plan = solveTargetAqiPlan({
      report: SAMPLE_REPORT,
      startingAqi: 40,
      targetAqi: 50,
    });

    expect(plan.treesNeeded).toBeGreaterThan(0);
    expect(plan.canReachTarget).toBe(true);
  });
});
