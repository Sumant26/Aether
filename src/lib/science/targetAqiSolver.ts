import type { CostAndRoiBreakdown, LocationAnalysisReport, SimulationParams } from '@/types/aether';
import { classifyUsAqi, estimatePm25FromUsAqi } from './aqi';
import { calculateCostAndRoi } from './costAndRoi';
import { computePostPlantingMapProjection } from './treeModel';

export interface TargetAqiActionItem {
  id: string;
  title: string;
  targetPercentOrCount: string;
  estimatedAqiDrop: number;
  category: 'trees' | 'transport' | 'industry' | 'waste-cooking' | 'dust' | 'health';
  detail: string;
}

export interface TargetAqiRequirementsManifest {
  hectaresNeeded: number;
  availablePlantableHectares: number;
  recommendedSpecies: string[];
  priorityLocations: string[];
  sensorsNeeded: number;
  indoorHepaAch: number;
  sampleRoomCadrM3h: number;
  costAndRoi: CostAndRoiBreakdown;
  policySafeguards: string[];
}

export interface TargetAqiPlan {
  startingAqi: number;
  targetAqi: number;
  startingPm25: number;
  targetPm25: number;
  requiredReductionPercent: number;
  treesNeeded: number;
  theoreticalTreesAlone: number;
  treesAloneSufficient: boolean;
  addedCanopyPercent: number;
  projectedCanopyPercent: number;
  achievedAqiTreesOnly: number;
  achievedAqiWithFullPlan: number;
  canReachTarget: boolean;
  recommendedSimulation: SimulationParams;
  actions: TargetAqiActionItem[];
  extraActionsForRemainingGap: string[];
  requirements: TargetAqiRequirementsManifest;
  summaryText: string;
}

function buildRequirementsManifest(params: {
  report: LocationAnalysisReport;
  treesNeeded: number;
  startingAqi: number;
  startingPm25: number;
  reductionFraction: number;
}): TargetAqiRequirementsManifest {
  const { report, treesNeeded, startingAqi, startingPm25, reductionFraction } = params;
  const safeAreaKm2 = Math.max(0.5, report.treeIntelligence.analysisAreaKm2);
  const hectaresNeeded = Math.max(1, Math.round(treesNeeded / 450));
  const availablePlantableHectares =
    report.treeIntelligence.requirementAnalysis.availablePlantableHectares;
  const recommendedSpecies = report.treeIntelligence.nativeRecommendedSpecies
    .slice(0, 4)
    .map((s) => `${s.commonName} (${s.scientificName})`);
  const priorityLocations = (report.actionPlaybook?.whereToDoIt?.zones ?? [])
    .slice(0, 4)
    .map((z) => z.label);
  const sensorsNeeded = Math.max(6, Math.round(safeAreaKm2 / 5));
  const indoorHepaAch = startingAqi > 100 ? 5 : 4;
  // Standard 25 m² room with 2.8 m ceiling = 70 m³
  const sampleRoomCadrM3h = 70 * indoorHepaAch;

  const costAndRoi = calculateCostAndRoi({
    plantableTrees: treesNeeded,
    currentPm25: startingPm25,
    targetPm25ReductionFraction: Math.max(0.05, reductionFraction),
    analysisAreaKm2: safeAreaKm2,
    population: report.location.population,
  });

  const policySafeguards = [
    'No Net Canopy Loss ordinance + 36-month drip-irrigation contracts for all new saplings',
    '24/7 continuous stack emission telemetry and automatic high-AQI construction/boiler pauses',
    'Low-emission transit priority zones, electric bus procurement, and protected bike corridors',
    'Zero open waste/crop burning enforcement paired with decentralized composting',
  ];

  return {
    hectaresNeeded,
    availablePlantableHectares,
    recommendedSpecies,
    priorityLocations,
    sensorsNeeded,
    indoorHepaAch,
    sampleRoomCadrM3h,
    costAndRoi,
    policySafeguards,
  };
}

/**
 * Reverse-solves how many trees and what non-tree interventions ("other things to do")
 * are needed to move a location from `startingAqi` (live or user-entered) to `targetAqi`.
 */
export function solveTargetAqiPlan(params: {
  report: LocationAnalysisReport;
  startingAqi?: number;
  targetAqi: number;
}): TargetAqiPlan {
  const { report } = params;
  const startingAqi = Math.max(5, Math.min(500, Math.round(params.startingAqi ?? report.currentAqi.usAqi)));
  const targetAqi = Math.max(5, Math.min(450, Math.round(params.targetAqi)));

  const usesLiveStart = Math.abs(startingAqi - report.currentAqi.usAqi) <= 1;
  const startingPm25 = usesLiveStart
    ? report.currentAqi.pollutants.pm25
    : estimatePm25FromUsAqi(startingAqi);
  const targetPm25 = estimatePm25FromUsAqi(targetAqi);

  const safeAreaKm2 = Math.max(0.5, report.treeIntelligence.analysisAreaKm2);
  const airshedCap = Math.max(
    5_000,
    report.treeIntelligence.requirementAnalysis.realisticPlantableCapacityTrees
  );
  const topSpecies = report.treeIntelligence.nativeRecommendedSpecies
    .slice(0, 2)
    .map((s) => s.commonName)
    .join(' & ');

  // Case 1: Already at or cleaner than target AQI — focus on preservation & buffers
  if (targetAqi >= startingAqi) {
    const maintenanceTrees = Math.round(airshedCap * 0.25);
    const maintSim: SimulationParams = {
      treesToPlant: maintenanceTrees,
      evAdoptionPercent: 30,
      industrialScrubberPercent: 30,
      cleanCookingAndWasteBanPercent: 30,
      dustControlPercent: 30,
    };
    const syntheticReport: LocationAnalysisReport = {
      ...report,
      currentAqi: {
        ...report.currentAqi,
        usAqi: startingAqi,
        pollutants: { ...report.currentAqi.pollutants, pm25: startingPm25 },
      },
    };
    const proj = computePostPlantingMapProjection(syntheticReport, maintSim);

    return {
      startingAqi,
      targetAqi,
      startingPm25,
      targetPm25,
      requiredReductionPercent: 0,
      treesNeeded: maintenanceTrees,
      theoreticalTreesAlone: Math.round(maintenanceTrees * 0.5),
      treesAloneSufficient: true,
      addedCanopyPercent: proj.addedCanopyPercent,
      projectedCanopyPercent: proj.projectedCanopyPercent,
      achievedAqiTreesOnly: proj.projectedAqiTreesOnly,
      achievedAqiWithFullPlan: proj.projectedAqiFullPlan,
      canReachTarget: true,
      recommendedSimulation: maintSim,
      actions: [
        {
          id: 'maintain-trees',
          title: 'Expand Preventive Native Buffers & Gardens',
          targetPercentOrCount: `+${maintenanceTrees.toLocaleString()} trees`,
          estimatedAqiDrop: Math.max(0, startingAqi - proj.projectedAqiTreesOnly),
          category: 'trees',
          detail: `Plant ${maintenanceTrees.toLocaleString()} native trees${topSpecies ? ` (${topSpecies})` : ''} along growth corridors and protect existing mature canopy.`,
        },
        {
          id: 'maintain-transit',
          title: 'Lock In Clean Transit & Stack Safeguards',
          targetPercentOrCount: '30% fleet & stack buffer',
          estimatedAqiDrop: Math.max(0, proj.projectedAqiTreesOnly - proj.projectedAqiFullPlan),
          category: 'transport',
          detail:
            'Keep EV bus lanes, continuous boiler telemetry, and zero open waste burning enforced so growth never pushes AQI above target.',
        },
      ],
      extraActionsForRemainingGap: [],
      requirements: buildRequirementsManifest({
        report,
        treesNeeded: maintenanceTrees,
        startingAqi,
        startingPm25,
        reductionFraction: 0.1,
      }),
      summaryText: `${report.location.name} is already at ${startingAqi} AQI (≤ target ${targetAqi}). Planting ${maintenanceTrees.toLocaleString()} preventive buffer trees and keeping clean-air safeguards locked in protects air quality long term.`,
    };
  }

  const requiredFraction = Math.max(0, Math.min(0.88, 1 - targetPm25 / Math.max(1, startingPm25)));
  const requiredReductionPercent = Math.round(requiredFraction * 100);

  // Solve tree count needed (using treeModel/computePostPlantingMapProjection curve:
  // max area-wide PM2.5 capture from trees is ~9.5% at ~4,500 trees/km²)
  const desiredTreeFraction = Math.min(0.095, requiredFraction);
  const solvedTreesForCurve = Math.round((desiredTreeFraction / 0.095) * 4500 * safeAreaKm2);
  const treesNeeded =
    requiredFraction > 0.095
      ? Math.max(airshedCap, solvedTreesForCurve)
      : Math.max(1_000, Math.min(airshedCap, solvedTreesForCurve));

  const actualTreeFraction = Math.min(0.12, (treesNeeded / safeAreaKm2 / 4500) * 0.095);
  const theoreticalTreesAlone = Math.max(
    treesNeeded,
    Math.round(
      report.treeIntelligence.requirementAnalysis.theoreticalTreesToOffsetLocalAnnualPm25Load *
        requiredFraction
    )
  );
  const treesAloneSufficient = requiredFraction <= 0.095;

  // Remaining fraction to close via non-tree actions (max combined weight = 0.24 + 0.26 + 0.22 + 0.12 = 0.84)
  const remainingFraction = Math.max(0, requiredFraction - actualTreeFraction);
  const nonTreeIntensity = Math.min(1, remainingFraction / 0.72);

  // Bias weights slightly toward the location's strongest emission drivers
  const shares = report.sourceAttribution;
  const findShare = (kw: string) =>
    shares.find((s) => s.category.toLowerCase().includes(kw))?.sharePercent ?? 20;

  const trafficBias = 0.85 + (findShare('traffic') / 100) * 0.6;
  const industryBias = 0.85 + (findShare('industrial') / 100) * 0.6;
  const wasteBias = 0.85 + ((findShare('agriculture') + findShare('residential')) / 100) * 0.45;
  const dustBias = 0.8 + (findShare('dust') / 100) * 0.65;

  const snap5 = (val: number) => Math.min(100, Math.max(0, Math.round((val * 100) / 5) * 5));

  let evPercent = treesAloneSufficient ? 0 : snap5(nonTreeIntensity * trafficBias);
  let industryPercent = treesAloneSufficient ? 0 : snap5(nonTreeIntensity * industryBias);
  let wastePercent = treesAloneSufficient ? 0 : snap5(nonTreeIntensity * wasteBias);
  let dustPercent = treesAloneSufficient ? 0 : snap5(nonTreeIntensity * dustBias);

  const syntheticReport: LocationAnalysisReport = {
    ...report,
    currentAqi: {
      ...report.currentAqi,
      usAqi: startingAqi,
      category: classifyUsAqi(startingAqi).category,
      pollutants: {
        ...report.currentAqi.pollutants,
        pm25: startingPm25,
        pm10: Math.max(report.currentAqi.pollutants.pm10, Math.round(startingPm25 * 1.75 * 10) / 10),
      },
    },
  };

  // Iteratively boost levers in 5% increments if needed so achieved AQI hits <= targetAqi when achievable
  for (let iter = 0; iter < 15; iter++) {
    const check = computePostPlantingMapProjection(syntheticReport, {
      treesToPlant: treesNeeded,
      evAdoptionPercent: evPercent,
      industrialScrubberPercent: industryPercent,
      cleanCookingAndWasteBanPercent: wastePercent,
      dustControlPercent: dustPercent,
    });
    if (check.projectedAqiFullPlan <= targetAqi) break;
    if (evPercent === 100 && industryPercent === 100 && wastePercent === 100 && dustPercent === 100) {
      break;
    }
    evPercent = Math.min(100, evPercent + 5);
    industryPercent = Math.min(100, industryPercent + 5);
    wastePercent = Math.min(100, wastePercent + 5);
    dustPercent = Math.min(100, dustPercent + 5);
  }

  const recommendedSimulation: SimulationParams = {
    treesToPlant: treesNeeded,
    evAdoptionPercent: evPercent,
    industrialScrubberPercent: industryPercent,
    cleanCookingAndWasteBanPercent: wastePercent,
    dustControlPercent: dustPercent,
  };

  const finalProj = computePostPlantingMapProjection(syntheticReport, recommendedSimulation);
  const totalDrop = Math.max(0, startingAqi - finalProj.projectedAqiFullPlan);
  const treeDrop = Math.max(0, startingAqi - finalProj.projectedAqiTreesOnly);
  const nonTreeDrop = Math.max(0, totalDrop - treeDrop);

  const actions: TargetAqiActionItem[] = [
    {
      id: 'plant-trees',
      title: 'Plant Native Trees, Hedges & Gardens',
      targetPercentOrCount: `${treesNeeded.toLocaleString()} trees (+${finalProj.addedCanopyPercent}% cover)`,
      estimatedAqiDrop: treeDrop,
      category: 'trees',
      detail: `Establish ${treesNeeded.toLocaleString()} climate-matched trees${topSpecies ? ` (${topSpecies})` : ''} across roadside buffers, school shields, and neighborhood gardens.`,
    },
  ];

  if (evPercent > 0) {
    actions.push({
      id: 'ev-transit',
      title: 'Electrify Buses, 2/3-Wheelers & Freight',
      targetPercentOrCount: `${evPercent}% fleet shift`,
      estimatedAqiDrop: Math.round(nonTreeDrop * 0.34),
      category: 'transport',
      detail: `Convert ${evPercent}% of urban buses, commercial vans, and two-wheelers to electric plus expand low-emission transit corridors.`,
    });
  }

  if (industryPercent > 0) {
    actions.push({
      id: 'industry-scrubbers',
      title: 'Install Industrial Scrubbers & Clean Heat',
      targetPercentOrCount: `${industryPercent}% stack upgrades`,
      estimatedAqiDrop: Math.round(nonTreeDrop * 0.32),
      category: 'industry',
      detail: `Retrofit ${industryPercent}% of industrial boilers, kilns, and power stacks with baghouse filters, SO₂ scrubbers, and 24/7 telemetry.`,
    });
  }

  if (wastePercent > 0) {
    actions.push({
      id: 'clean-cooking-waste',
      title: 'Eliminate Open Waste/Crop Burning & Dirty Cooking',
      targetPercentOrCount: `${wastePercent}% burn elimination`,
      estimatedAqiDrop: Math.round(nonTreeDrop * 0.22),
      category: 'waste-cooking',
      detail: `Achieve ${wastePercent}% clean electric/LPG cooking adoption and municipal composting/biochar so smoke plumes stop.`,
    });
  }

  if (dustPercent > 0) {
    actions.push({
      id: 'dust-control',
      title: 'Mechanized Street Sweeping & Construction Covers',
      targetPercentOrCount: `${dustPercent}% dust control`,
      estimatedAqiDrop: Math.max(0, nonTreeDrop - Math.round(nonTreeDrop * 0.88)),
      category: 'dust',
      detail: `Enforce ${dustPercent}% coverage of water-mist barriers, vacuum road sweeping, and ground-cover vegetation on bare shoulders.`,
    });
  }

  if (startingAqi > 100) {
    actions.push({
      id: 'immediate-hepa',
      title: 'Immediate Indoor HEPA & Clean-Hour Protection',
      targetPercentOrCount: '4–5 ACH indoor CADR',
      estimatedAqiDrop: 0,
      category: 'health',
      detail: `While policies scale up, run H13 HEPA purifiers indoors and schedule outdoor activity during cleaner forecast windows (${report.forecast48h.bestOutdoorWindow}).`,
    });
  }

  const canReachTarget = finalProj.projectedAqiFullPlan <= targetAqi + 3;
  const remainingGapPts = Math.max(0, finalProj.projectedAqiFullPlan - targetAqi);

  const extraActionsForRemainingGap: string[] = !canReachTarget
    ? [
        `Regional & Transboundary Airshed Cuts (${finalProj.projectedAqiFullPlan} → ${targetAqi} AQI): City-level measures cap at ~82% local PM2.5 reduction because ~18% of pollution blows in from regional power plants, highways, brick kilns, and crop burning 30–300 km upwind—cutting those requires state/national airshed enforcement.`,
        `100% Zero-Emission Grid & Freight Transition: Phase out remaining coal/diesel power generation, heavy diesel freight, and backup generators across the wider metro basin.`,
        targetAqi < 20
          ? `Realistic Ambient Floor (~15–30 AQI) + Indoor Protection: Natural mineral dust, sea salt, and biogenic aerosols keep most inhabited cities above ~15–25 AQI outdoors. To achieve ≤${targetAqi} AQI indoors right now, run H13 HEPA filtration at 5 ACH.`
          : `Multi-Decade Ecological Buffer Ring: Restore surrounding watershed forests and dryland cover outside the ${safeAreaKm2.toFixed(0)} km² city boundary to suppress regional windblown dust.`,
      ]
    : [];

  const summaryText = treesAloneSufficient
    ? `Target ${targetAqi} AQI is close enough that planting ${treesNeeded.toLocaleString()} native trees (+${finalProj.addedCanopyPercent}% canopy) can achieve ~${finalProj.projectedAqiTreesOnly} AQI.`
    : canReachTarget
      ? `Planting ${treesNeeded.toLocaleString()} native trees (+${finalProj.addedCanopyPercent}% canopy) lowers AQI from ${startingAqi} to ~${finalProj.projectedAqiTreesOnly} (trees alone would theoretically need ~${theoreticalTreesAlone.toLocaleString()} trees). Combining trees with the emission cuts below brings AQI to ~${finalProj.projectedAqiFullPlan}.`
      : `Maxed-out local trees (${treesNeeded.toLocaleString()}) + local emission cuts lower AQI from ${startingAqi} down to ~${finalProj.projectedAqiFullPlan} (cutting ~82% of local PM2.5). Closing the remaining ${remainingGapPts} AQI points to reach ${targetAqi} AQI requires regional upwind controls beyond the city boundary.`;

  return {
    startingAqi,
    targetAqi,
    startingPm25,
    targetPm25,
    requiredReductionPercent,
    treesNeeded,
    theoreticalTreesAlone,
    treesAloneSufficient,
    addedCanopyPercent: finalProj.addedCanopyPercent,
    projectedCanopyPercent: finalProj.projectedCanopyPercent,
    achievedAqiTreesOnly: finalProj.projectedAqiTreesOnly,
    achievedAqiWithFullPlan: finalProj.projectedAqiFullPlan,
    canReachTarget,
    recommendedSimulation,
    actions,
    extraActionsForRemainingGap,
    requirements: buildRequirementsManifest({
      report,
      treesNeeded,
      startingAqi,
      startingPm25,
      reductionFraction: Math.max(0.05, (startingPm25 - estimatePm25FromUsAqi(finalProj.projectedAqiFullPlan)) / Math.max(1, startingPm25)),
    }),
    summaryText,
  };
}
