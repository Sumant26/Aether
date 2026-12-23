import { describe, expect, it } from 'vitest';
import {
  analyzeTreeCapacityAndRequirements,
  calculateOneTreeImpact,
  computePostPlantingMapProjection,
} from '@/lib/science/treeModel';
import type { LocationAnalysisReport } from '@/types/aether';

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

  it('computes projected post-planting canopy cover and AQI improvement', () => {
    const mockReport = {
      currentAqi: {
        usAqi: 158,
        pollutants: { pm25: 68, pm10: 120, no2: 45, so2: 18, o3: 70, co: 750 },
      },
      treeIntelligence: {
        analysisAreaKm2: 78.5,
        canopyCoverPercent: 18,
        estimatedTreeCount: 370_000,
      },
      otherDetails: { climateZone: 'Humid Subtropical' },
    } as unknown as LocationAnalysisReport;

    const proj = computePostPlantingMapProjection(mockReport, {
      treesToPlant: 250_000,
      evAdoptionPercent: 50,
      industrialScrubberPercent: 50,
      cleanCookingAndWasteBanPercent: 50,
      dustControlPercent: 50,
    });

    expect(proj.projectedCanopyPercent).toBeGreaterThan(proj.currentCanopyPercent);
    expect(proj.projectedAqiTreesOnly).toBeLessThan(proj.currentUsAqi);
    expect(proj.projectedAqiFullPlan).toBeLessThanOrEqual(proj.projectedAqiTreesOnly);
  });
});
