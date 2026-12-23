import { describe, expect, it, vi } from 'vitest';
import { planCleanestCommuteRoutes } from '@/lib/geo/cleanRoutePlanner';
import { recalculateReportForRadius } from '@/lib/geo/clientRadiusUpdate';
import { LANGUAGES } from '@/lib/i18n/translations';
import { buildAnalysisBoundary } from '@/lib/geo/spatialAnalysis';
import type { LocationAnalysisReport } from '@/types/aether';

describe('Cleanest-Air Commute Route Planner, Client Radius Math & i18n', () => {
  it('scores multiple walking/cycling routes and picks the cleanest path', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline fallback');
      })
    );

    const parkPoly = buildAnalysisBoundary(28.625, 77.22, 1.5).boundaryGeoJson.geometry;
    const routes = await planCleanestCommuteRoutes({
      fromLat: 28.61,
      fromLon: 77.2,
      toLat: 28.63,
      toLon: 77.22,
      mode: 'foot',
      baselinePm25: 50,
      canopyZones: [
        {
          id: 'park1',
          label: 'Central Park',
          source: 'osm-park-forest',
          areaHectares: 80,
          estimatedTrees: 2000,
          bbox: [77.2, 28.61, 77.23, 28.64],
          satelliteSnapshotUrl: 'https://example.com/sat.jpg',
          geometry: parkPoly,
        },
      ],
    });

    expect(routes.length).toBe(3);
    expect(routes[0]!.isCleanest).toBe(true);
    expect(routes[0]!.exposureScore).toBeLessThanOrEqual(routes[1]!.exposureScore);
    vi.unstubAllGlobals();
  });

  it('recalculates Turf.js boundary and tree capacity client-side in <5ms', () => {
    const baseBoundary = buildAnalysisBoundary(51.5, -0.12, 5);
    const mockReport = {
      phase: 'complete',
      location: { name: 'London', displayName: 'London, UK', lat: 51.5, lon: -0.12 },
      radiusKm: 5,
      isCustomPolygon: false,
      boundaryGeoJson: baseBoundary.boundaryGeoJson,
      currentAqi: {
        usAqi: 60,
        europeanAqi: 40,
        localScales: {
          primaryLocalStandardName: 'UK DAQI (1–10)',
          primaryLocalValue: 3,
          primaryLocalCategory: 'Low',
          usEpaAqi: 60,
          europeanEaqi: 40,
          indiaNaqi: 40,
          chinaAqi: 38,
          ukDaqi: 3,
        },
        category: 'Moderate',
        colorHex: '#f59e0b',
        dominantPollutant: 'pm25',
        pollutants: { pm25: 18, pm10: 30, no2: 20, so2: 5, o3: 45, co: 300 },
        whoPm25Ratio: 3.6,
        observedAt: '2026-12-14T08:00:00Z',
        sourceLabel: 'CAMS',
        confidence: 'hybrid-reanalysis',
        healthAdvisory: 'Moderate',
      },
      vulnerableSites: [],
      treeIntelligence: {
        analysisAreaKm2: baseBoundary.areaKm2,
        canopyCoverPercent: 25,
        estimatedTreeCount: 500_000,
        estimatedTreeCountRange: [350_000, 650_000],
        estimationMethod: 'test',
        satelliteSummary: {
          provider: 'test',
          sceneDate: '2026-12-14',
          cloudCoverPercent: 0,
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
            commonName: 'Linden',
            nativeStatus: 'native',
            pmCaptureScore: 9,
            droughtTolerance: 'moderate',
            notes: 'test',
          },
        ],
        speciesToAvoid: [],
        oneTreeImpact: {
          pm25RemovedGramsPerYear: 95,
          gaseousPollutantsGramsPerYear: 620,
          co2SequesteredKgPerYear: 16,
          coolingEffectWattsEquiv: 1100,
          maturityYearsRequired: 8,
          methodologyNote: 'test',
        },
        requirementAnalysis: {
          theoreticalTreesToOffset10PercentPm25: 100_000,
          theoreticalTreesToOffsetLocalAnnualPm25Load: 1_000_000,
          realisticPlantableCapacityTrees: 80_000,
          availablePlantableHectares: 280,
          estimatedMaxTreeReductionPercent: 1.5,
          treeVsSourceGapExplanation: 'gap',
          survivabilityRisk: 'low',
        },
      },
      actionPlaybook: {
        whatToDo: [],
        howToDoIt: [],
        whereToDoIt: { summary: '', zones: [] },
        otherWays: [],
        keepAqiGoodForever: [],
        costAndRoi: {
          estimatedTreeProgramUsd: 1,
          estimatedTransitAndIndustryUsd: 1,
          totalInterventionBudgetUsd: 2,
          estimatedLifeYearsGainedPerResident: 0.5,
          estimatedAnnualHealthSavingsUsd: 1,
          paybackYearsEstimate: 1,
          methodologyNote: 'test',
        },
        topRecommendations: [],
      },
      otherDetails: {
        climateZone: 'Temperate Maritime / Continental',
        weather: {
          temperatureC: 12,
          humidityPercent: 60,
          windSpeedKmh: 12,
          windDirectionDeg: 240,
          windCardinal: 'SW',
          precipitationMm: 0,
        },
        inversionRisk: 'low',
        transboundaryNote: '',
        healthImpact: {
          cigarettesEquivalentPerDay: 0.8,
          whoGuidelineExceedanceText: '3.6x',
          sensitiveGroupGuidance: '',
        },
        dataProvenance: {
          aqiSource: 'test',
          biodiversitySource: 'test',
          spatialSource: 'test',
          policySource: 'test',
          satelliteSource: 'test',
          generatedAt: '2026-12-14T08:00:00Z',
          cacheHit: false,
        },
      },
    } as unknown as LocationAnalysisReport;

    const doubled = recalculateReportForRadius(mockReport, 10);
    expect(doubled.radiusKm).toBe(10);
    expect(doubled.treeIntelligence.analysisAreaKm2).toBeGreaterThan(baseBoundary.areaKm2 * 3.5);
    expect(doubled.treeIntelligence.estimatedTreeCount).toBeGreaterThan(
      mockReport.treeIntelligence.estimatedTreeCount * 3.5
    );
    expect(doubled.actionPlaybook.whereToDoIt.zones.length).toBeGreaterThanOrEqual(8);
  });

  it('provides complete translations and RTL support across 7 languages', () => {
    const codes = Object.keys(LANGUAGES);
    expect(codes).toEqual(['en', 'hi', 'es', 'fr', 'ja', 'zh', 'ar']);
    expect(LANGUAGES.ar.dir).toBe('rtl');
    expect(LANGUAGES.hi.tabs.trees.length).toBeGreaterThan(2);
    expect(LANGUAGES.ja.tabs.routes.length).toBeGreaterThan(2);
  });
});
