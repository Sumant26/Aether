import type {
  ClimateZone,
  LocationAnalysisReport,
  OneTreeImpact,
  SimulationParams,
  TreeRequirementAnalysis,
} from '@/types/aether';
import { classifyUsAqi, computeUsAqiFromPollutants } from './aqi';

/**
 * Estimates annual pollutant removal for a single mature tree using i-Tree Eco
 * dry-deposition & sequestration ranges adjusted by climate growing-season length
 * and ambient pollution concentration.
 */
export function calculateOneTreeImpact(
  climateZone: ClimateZone,
  ambientPm25: number
): OneTreeImpact {
  const climateMultiplier: Record<ClimateZone, number> = {
    'Tropical Wet': 1.25,
    'Tropical Savanna': 1.15,
    'Humid Subtropical': 1.15,
    Mediterranean: 1.0,
    'Temperate Maritime / Continental': 0.9,
    'Arid / Semi-Arid': 0.65,
    'Alpine / Highland': 0.72,
    'Boreal / Subarctic': 0.6,
  };

  const factor = climateMultiplier[climateZone];
  // Deposition scales moderately with ambient PM2.5 concentration (capped to avoid unrealistic extrapolation)
  const concentrationScale = Math.min(2.2, Math.max(0.5, ambientPm25 / 25));

  // Typical mature urban tree: ~70–220 g PM2.5/year, ~400–1,400 g gaseous (O3+NO2+SO2)/year, ~12–25 kg CO2/year
  const pm25RemovedGramsPerYear = Math.round(115 * factor * concentrationScale);
  const gaseousPollutantsGramsPerYear = Math.round(780 * factor * Math.min(1.6, concentrationScale));
  const co2SequesteredKgPerYear = Math.round(18 * factor * 10) / 10;
  const coolingEffectWattsEquiv = Math.round(1200 * factor);

  return {
    pm25RemovedGramsPerYear,
    gaseousPollutantsGramsPerYear,
    co2SequesteredKgPerYear,
    coolingEffectWattsEquiv,
    maturityYearsRequired: climateZone === 'Arid / Semi-Arid' || climateZone === 'Boreal / Subarctic' ? 12 : 8,
    methodologyNote:
      'Derived from USDA i-Tree Eco dry-deposition models adjusted for biome growing season and ambient PM2.5 flux. Saplings deliver ~10–20% of this until reaching canopy maturity.',
  };
}

/**
 * Estimates total existing trees from green canopy percentage & radius area,
 * plus realistic vs. theoretical planting requirements.
 */
export function analyzeTreeCapacityAndRequirements(params: {
  analysisAreaKm2: number;
  canopyCoverPercent: number;
  ambientPm25: number;
  climateZone: ClimateZone;
  oneTreeImpact: OneTreeImpact;
}): {
  estimatedTreeCount: number;
  estimatedTreeCountRange: [number, number];
  requirementAnalysis: TreeRequirementAnalysis;
} {
  const { analysisAreaKm2, canopyCoverPercent, ambientPm25, climateZone, oneTreeImpact } = params;

  const areaM2 = analysisAreaKm2 * 1_000_000;
  const canopyAreaM2 = areaM2 * (canopyCoverPercent / 100);
  // Typical mixed urban/peri-urban crown area ~ 38 m² (diameter ~7m)
  const avgCrownAreaM2 = climateZone === 'Arid / Semi-Arid' ? 24 : 38;
  const estimatedTreeCount = Math.round(canopyAreaM2 / avgCrownAreaM2);
  const estimatedTreeCountRange: [number, number] = [
    Math.round(estimatedTreeCount * 0.72),
    Math.round(estimatedTreeCount * 1.32),
  ];

  // Atmospheric mixing height ~500m over the area, refreshed by wind ~250 times/year equivalent flux
  // Used to illustrate the physical mass of local particulate turnover vs tree deposition
  const mixingVolumeM3 = areaM2 * 400;
  const annualAirTurnovers = 300;
  const annualPm25MassGrams =
    mixingVolumeM3 * (Math.max(1, ambientPm25) / 1_000_000) * annualAirTurnovers;

  const theoreticalTreesToOffsetLocalAnnualPm25Load = Math.max(
    1000,
    Math.round(annualPm25MassGrams / Math.max(20, oneTreeImpact.pm25RemovedGramsPerYear))
  );
  const theoreticalTreesToOffset10PercentPm25 = Math.round(
    theoreticalTreesToOffsetLocalAnnualPm25Load * 0.1
  );

  // Realistic available plantable land in urban/peri-urban zones:
  // Includes street verges, parks, school/hospital grounds, rail/canal corridors, and pocket forests
  const nonCanopyHectares = Math.max(0, analysisAreaKm2 * 100 * (1 - canopyCoverPercent / 100));
  const plantableShare =
    climateZone === 'Arid / Semi-Arid' ? 0.12 : canopyCoverPercent > 45 ? 0.15 : 0.24;
  const availablePlantableHectares = Math.round(nonCanopyHectares * plantableShare);
  // ~450 mixed urban street, park & dense Miyawaki pocket-forest trees per plantable hectare
  const realisticPlantableCapacityTrees = availablePlantableHectares * 450;

  const maxTreeReductionRatio = Math.min(
    0.075,
    (realisticPlantableCapacityTrees / Math.max(1, theoreticalTreesToOffsetLocalAnnualPm25Load)) * 0.65
  );
  const estimatedMaxTreeReductionPercent =
    Math.round(Math.max(0.4, maxTreeReductionRatio * 100) * 10) / 10;

  const survivabilityRisk: 'low' | 'moderate' | 'high' =
    climateZone === 'Arid / Semi-Arid' || climateZone === 'Boreal / Subarctic'
      ? 'high'
      : climateZone === 'Alpine / Highland' || climateZone === 'Tropical Savanna'
        ? 'moderate'
        : 'low';

  return {
    estimatedTreeCount,
    estimatedTreeCountRange,
    requirementAnalysis: {
      theoreticalTreesToOffset10PercentPm25,
      theoreticalTreesToOffsetLocalAnnualPm25Load,
      realisticPlantableCapacityTrees,
      availablePlantableHectares,
      estimatedMaxTreeReductionPercent,
      survivabilityRisk,
      treeVsSourceGapExplanation: `Planting all ${realisticPlantableCapacityTrees.toLocaleString()} feasible trees across ${availablePlantableHectares.toLocaleString()} ha of open corridors & parks can lower area-wide PM2.5 by ~${estimatedMaxTreeReductionPercent}% (and up to 25% right behind dense roadside hedges). Closing the rest of the AQI gap requires cutting emissions at the source (transport, industry, and burning).`,
    },
  };
}

export interface PostPlantingProjection {
  treesPlanted: number;
  currentCanopyPercent: number;
  addedCanopyPercent: number;
  projectedCanopyPercent: number;
  projectedTotalTrees: number;
  currentUsAqi: number;
  projectedAqiTreesOnly: number;
  projectedAqiTreesOnlyColor: string;
  projectedPm25TreesOnly: number;
  projectedAqiFullPlan: number;
  projectedAqiFullPlanColor: string;
}

/**
 * Computes projected area-wide tree canopy % and AQI improvements if the user's
 * simulated trees (and optionally all clean-air levers) are planted & mature.
 */
export function computePostPlantingMapProjection(
  report: LocationAnalysisReport,
  simulation: SimulationParams
): PostPlantingProjection {
  const safeAreaKm2 = Math.max(0.5, report.treeIntelligence.analysisAreaKm2);
  const areaM2 = safeAreaKm2 * 1_000_000;
  const avgCrownAreaM2 = report.otherDetails.climateZone === 'Arid / Semi-Arid' ? 24 : 38;

  const currentCanopyPercent = report.treeIntelligence.canopyCoverPercent;
  const addedCanopyPercent =
    Math.round(((Math.max(0, simulation.treesToPlant) * avgCrownAreaM2) / areaM2) * 100 * 10) / 10;
  const projectedCanopyPercent = Math.min(
    88,
    Math.round((currentCanopyPercent + addedCanopyPercent) * 10) / 10
  );
  const projectedTotalTrees =
    report.treeIntelligence.estimatedTreeCount + Math.max(0, simulation.treesToPlant);

  const treeDensityPerKm2 = Math.max(0, simulation.treesToPlant) / safeAreaKm2;
  // Area-wide canopy + localized corridor/cooling deposition effect capped realistically at 12%
  const treePmReduction = Math.min(0.12, (treeDensityPerKm2 / 4500) * 0.095);
  const p = report.currentAqi.pollutants;

  const projectedPm25TreesOnly = Math.max(
    1.5,
    Math.round(p.pm25 * (1 - treePmReduction) * 10) / 10
  );
  const treesOnlyPollutants = {
    pm25: projectedPm25TreesOnly,
    pm10: Math.max(2, Math.round(p.pm10 * (1 - treePmReduction * 1.15) * 10) / 10),
    no2: Math.max(1, Math.round(p.no2 * (1 - treePmReduction * 0.65) * 10) / 10),
    so2: Math.max(0.5, Math.round(p.so2 * (1 - treePmReduction * 0.45) * 10) / 10),
    o3: Math.max(10, Math.round(p.o3 * (1 - treePmReduction * 0.55) * 10) / 10),
    co: p.co,
  };
  const treesOnlyAqiRaw = computeUsAqiFromPollutants(treesOnlyPollutants).usAqi;
  const projectedAqiTreesOnly =
    simulation.treesToPlant > 0
      ? Math.min(report.currentAqi.usAqi, treesOnlyAqiRaw)
      : report.currentAqi.usAqi;
  const projectedAqiTreesOnlyColor = classifyUsAqi(projectedAqiTreesOnly).colorHex;

  const evReduction = (simulation.evAdoptionPercent / 100) * 0.24;
  const industryReduction = (simulation.industrialScrubberPercent / 100) * 0.26;
  const wasteReduction = (simulation.cleanCookingAndWasteBanPercent / 100) * 0.22;
  const dustReduction = (simulation.dustControlPercent / 100) * 0.12;
  const combinedReduction = Math.min(
    0.82,
    treePmReduction + evReduction + industryReduction + wasteReduction + dustReduction
  );

  const fullPollutants = {
    pm25: Math.max(1.5, Math.round(p.pm25 * (1 - combinedReduction) * 10) / 10),
    pm10: Math.max(2, Math.round(p.pm10 * (1 - Math.min(0.85, combinedReduction + dustReduction * 0.5)) * 10) / 10),
    no2: Math.max(1, Math.round(p.no2 * (1 - Math.min(0.85, evReduction * 2.2 + treePmReduction * 0.6)) * 10) / 10),
    so2: Math.max(0.5, Math.round(p.so2 * (1 - Math.min(0.85, industryReduction * 2.2)) * 10) / 10),
    o3: Math.max(10, Math.round(p.o3 * (1 - Math.min(0.65, evReduction * 0.7 + treePmReduction * 0.55)) * 10) / 10),
    co: Math.max(100, Math.round(p.co * (1 - wasteReduction * 0.8))),
  };
  const projectedAqiFullPlan = Math.min(
    projectedAqiTreesOnly,
    computeUsAqiFromPollutants(fullPollutants).usAqi
  );
  const projectedAqiFullPlanColor = classifyUsAqi(projectedAqiFullPlan).colorHex;

  return {
    treesPlanted: simulation.treesToPlant,
    currentCanopyPercent,
    addedCanopyPercent,
    projectedCanopyPercent,
    projectedTotalTrees,
    currentUsAqi: report.currentAqi.usAqi,
    projectedAqiTreesOnly,
    projectedAqiTreesOnlyColor,
    projectedPm25TreesOnly,
    projectedAqiFullPlan,
    projectedAqiFullPlanColor,
  };
}
