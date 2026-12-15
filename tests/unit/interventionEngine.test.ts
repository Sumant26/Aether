import { describe, expect, it } from 'vitest';
import {
  buildActionPlaybook,
  inferSourceAttribution,
} from '@/lib/science/interventionEngine';
import { calculateOneTreeImpact } from '@/lib/science/treeModel';

describe('Source attribution and action playbook engine', () => {
  it('infers source breakdown summing to exactly 100%', () => {
    const sources = inferSourceAttribution({
      pollutants: { pm25: 62, pm10: 130, no2: 48, so2: 18, o3: 55, co: 800 },
      climateZone: 'Humid Subtropical',
      population: 5_000_000,
      roadDensityScore: 0.85,
    });

    const total = sources.reduce((sum, s) => sum + s.sharePercent, 0);
    expect(total).toBe(100);
    expect(sources[0]!.sharePercent).toBeGreaterThanOrEqual(sources[sources.length - 1]!.sharePercent);
  });

  it('builds complete What, How, Where, Other Ways, Permanent Safeguards, and Top Recommendations', () => {
    const sources = inferSourceAttribution({
      pollutants: { pm25: 45, pm10: 85, no2: 32, so2: 12, o3: 60, co: 500 },
      climateZone: 'Temperate Maritime / Continental',
      roadDensityScore: 0.6,
    });

    const playbook = buildActionPlaybook({
      locationName: 'London',
      usAqi: 125,
      climateZone: 'Temperate Maritime / Continental',
      sources,
      treeIntelligence: {
        analysisAreaKm2: 78.5,
        canopyCoverPercent: 25,
        estimatedTreeCount: 516_000,
        estimatedTreeCountRange: [370_000, 680_000],
        estimationMethod: 'test',
        satelliteSummary: {
          provider: 'test',
          sceneDate: '2026-12-10',
          cloudCoverPercent: 5,
          ndviMean: 0.4,
          vegetationCoverPercent: 25,
          builtUpPercent: 55,
          bareLandPercent: 20,
          method: 'biome-osm-composite',
        },
        localTreePhotos: [],
        existingTreeZones: [],
        observedSpecies: [],
        nativeRecommendedSpecies: [
          {
            scientificName: 'Tilia cordata',
            commonName: 'Small-Leaved Linden',
            nativeStatus: 'native',
            pmCaptureScore: 9,
            droughtTolerance: 'moderate',
            notes: 'test',
          },
        ],
        speciesToAvoid: [],
        oneTreeImpact: calculateOneTreeImpact('Temperate Maritime / Continental', 45),
        requirementAnalysis: {
          theoreticalTreesToOffset10PercentPm25: 1_000_000,
          theoreticalTreesToOffsetLocalAnnualPm25Load: 10_000_000,
          realisticPlantableCapacityTrees: 120_000,
          availablePlantableHectares: 428,
          estimatedMaxTreeReductionPercent: 1.5,
          treeVsSourceGapExplanation: 'gap',
          survivabilityRisk: 'low',
        },
      },
      plantingZones: [],
    });

    expect(playbook.whatToDo.length).toBeGreaterThanOrEqual(4);
    expect(playbook.howToDoIt.length).toBeGreaterThanOrEqual(3);
    expect(playbook.otherWays.length).toBeGreaterThanOrEqual(4);
    expect(playbook.keepAqiGoodForever.length).toBeGreaterThanOrEqual(5);
    expect(playbook.topRecommendations.length).toBeGreaterThanOrEqual(3);
  });
});
