import { describe, expect, it } from 'vitest';
import {
  analyzeTreeCapacityAndRequirements,
  calculateOneTreeImpact,
} from '@/lib/science/treeModel';

describe('Tree ecological & i-Tree deposition models', () => {
  it('computes higher annual PM2.5 removal in tropical wet climates than arid climates', () => {
    const tropical = calculateOneTreeImpact('Tropical Wet', 40);
    const arid = calculateOneTreeImpact('Arid / Semi-Arid', 40);

    expect(tropical.pm25RemovedGramsPerYear).toBeGreaterThan(arid.pm25RemovedGramsPerYear);
    expect(tropical.co2SequesteredKgPerYear).toBeGreaterThan(arid.co2SequesteredKgPerYear);
    expect(arid.maturityYearsRequired).toBeGreaterThan(tropical.maturityYearsRequired);
  });

  it('calculates existing tree count and realistic plantable cap with scientific gap', () => {
    const oneTree = calculateOneTreeImpact('Humid Subtropical', 55);
    const result = analyzeTreeCapacityAndRequirements({
      analysisAreaKm2: 78.5,
      canopyCoverPercent: 20,
      ambientPm25: 55,
      climateZone: 'Humid Subtropical',
      oneTreeImpact: oneTree,
    });

    expect(result.estimatedTreeCount).toBeGreaterThan(100_000);
    expect(result.estimatedTreeCountRange[0]).toBeLessThan(result.estimatedTreeCount);
    expect(result.estimatedTreeCountRange[1]).toBeGreaterThan(result.estimatedTreeCount);
    expect(result.requirementAnalysis.realisticPlantableCapacityTrees).toBeGreaterThan(0);
    expect(result.requirementAnalysis.estimatedMaxTreeReductionPercent).toBeLessThanOrEqual(8);
    expect(result.requirementAnalysis.treeVsSourceGapExplanation).toContain('source');
  });
});
