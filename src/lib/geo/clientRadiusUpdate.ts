import type { LocationAnalysisReport } from '@/types/aether';
import {
  buildAnalysisBoundary,
  generateExistingTreeZones,
  generatePriorityPlantingZones,
} from './spatialAnalysis';
import { calculateCostAndRoi } from '@/lib/science/costAndRoi';
import { analyzeTreeCapacityAndRequirements } from '@/lib/science/treeModel';

/**
 * Pure client-side (<5 ms) radius recalculation so dragging the Radius slider
 * updates Turf.js boundaries, tree counts, planting capacities, and ROI instantly
 * with zero backend/network round-trips.
 */
export function recalculateReportForRadius(
  report: LocationAnalysisReport,
  newRadiusKm: number
): LocationAnalysisReport {
  const safeRadius = Math.max(1, Math.min(50, Math.round(newRadiusKm * 10) / 10));
  const { lat, lon } = report.location;

  const { boundaryGeoJson, areaKm2 } = buildAnalysisBoundary(lat, lon, safeRadius);

  const treeCapacity = analyzeTreeCapacityAndRequirements({
    analysisAreaKm2: areaKm2,
    canopyCoverPercent: report.treeIntelligence.canopyCoverPercent,
    ambientPm25: report.currentAqi.pollutants.pm25,
    climateZone: report.otherDetails.climateZone,
    oneTreeImpact: report.treeIntelligence.oneTreeImpact,
  });

  const existingTreeZones = generateExistingTreeZones({
    lat,
    lon,
    radiusKm: safeRadius,
    greenAnchors: [],
    estimatedTreeCount: treeCapacity.estimatedTreeCount,
    analysisAreaKm2: areaKm2,
    canopyCoverPercent: report.treeIntelligence.canopyCoverPercent,
  });

  const recommendedSpeciesNames = report.treeIntelligence.nativeRecommendedSpecies.map(
    (s) => `${s.commonName} (${s.scientificName})`
  );

  const plantingZones = generatePriorityPlantingZones({
    lat,
    lon,
    radiusKm: safeRadius,
    windDirectionDeg: report.otherDetails.weather.windDirectionDeg,
    roadAnchors: [],
    vulnerableSites: report.vulnerableSites,
    availablePlantableHectares: treeCapacity.requirementAnalysis.availablePlantableHectares,
    recommendedSpeciesNames,
  });

  const costAndRoi = calculateCostAndRoi({
    plantableTrees: treeCapacity.requirementAnalysis.realisticPlantableCapacityTrees,
    currentPm25: report.currentAqi.pollutants.pm25,
    targetPm25ReductionFraction: 0.45,
    analysisAreaKm2: areaKm2,
    population: report.location.population,
  });

  return {
    ...report,
    radiusKm: safeRadius,
    isCustomPolygon: false,
    boundaryGeoJson,
    treeIntelligence: {
      ...report.treeIntelligence,
      analysisAreaKm2: areaKm2,
      estimatedTreeCount: treeCapacity.estimatedTreeCount,
      estimatedTreeCountRange: treeCapacity.estimatedTreeCountRange,
      existingTreeZones,
      requirementAnalysis: treeCapacity.requirementAnalysis,
    },
    actionPlaybook: {
      ...report.actionPlaybook,
      whereToDoIt: {
        summary: `Mapped ${existingTreeZones.length} existing tree canopy zones alongside ${plantingZones.length} new expansion zones inside the ${areaKm2.toFixed(1)} km² airshed.`,
        zones: plantingZones,
      },
      costAndRoi,
    },
  };
}
