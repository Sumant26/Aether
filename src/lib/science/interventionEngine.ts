import type {
  ActionPlaybook,
  ClimateZone,
  PermanentSafeguard,
  PlantingZoneFeature,
  PollutantSnapshot,
  SourceAttributionItem,
  TreeIntelligenceReport,
} from '@/types/aether';
import { calculateCostAndRoi } from './costAndRoi';

export function inferSourceAttribution(params: {
  pollutants: PollutantSnapshot;
  climateZone: ClimateZone;
  population?: number;
  roadDensityScore: number;
}): SourceAttributionItem[] {
  const { pollutants, climateZone, population = 250_000, roadDensityScore } = params;
  const pmRatio = pollutants.pm10 > 0 ? pollutants.pm25 / pollutants.pm10 : 0.55;

  const traffic = 22 + Math.min(24, (pollutants.no2 / 40) * 18) + roadDensityScore * 12;
  const industry = 16 + Math.min(25, (pollutants.so2 / 20) * 20);
  const dust =
    (climateZone === 'Arid / Semi-Arid' ? 24 : 10) + (pmRatio < 0.48 ? 16 : 4);
  const biomass =
    (climateZone === 'Boreal / Subarctic' || climateZone === 'Alpine / Highland' ? 18 : 12) +
    (pollutants.co > 600 ? 12 : 4);
  const residential = population > 1_000_000 ? 12 : 16;

  const total = traffic + industry + dust + biomass + residential;
  const norm = (val: number) => Math.round((val / total) * 100);

  const items: SourceAttributionItem[] = [
    {
      category: 'Vehicular Traffic & Transport',
      sharePercent: norm(traffic),
      confidence: 'estimated',
      explanation: `NO₂ (${pollutants.no2.toFixed(1)} µg/m³) and urban corridor density indicate tailpipe exhaust and brake/tire wear.`,
    },
    {
      category: 'Industrial & Power Generation',
      sharePercent: norm(industry),
      confidence: 'estimated',
      explanation: `SO₂ (${pollutants.so2.toFixed(1)} µg/m³) and regional background PM2.5 reflect fossil fuel combustion & manufacturing plumes.`,
    },
    {
      category: 'Construction & Road Dust',
      sharePercent: norm(dust),
      confidence: 'estimated',
      explanation: `Coarse PM10/PM2.5 ratio (${(1 - pmRatio).toFixed(2)} coarse fraction) and ${climateZone} dryness drive resuspended dust.`,
    },
    {
      category: 'Agriculture & Biomass Burning',
      sharePercent: norm(biomass),
      confidence: 'estimated',
      explanation: `CO (${pollutants.co.toFixed(0)} µg/m³) and seasonal fine particulates indicate crop/waste burning or wood-smoke.`,
    },
    {
      category: 'Residential Heating & Cooking',
      sharePercent: norm(residential),
      confidence: 'estimated',
      explanation: 'Household fuel use, backup generators, and commercial cooking emissions.',
    },
  ];

  const sum = items.reduce((acc, item) => acc + item.sharePercent, 0);
  if (items[0] && sum !== 100) {
    items[0].sharePercent += 100 - sum;
  }

  return items.sort((a, b) => b.sharePercent - a.sharePercent);
}

export function buildPermanentSafeguards(
  locationName: string,
  climateZone: ClimateZone
): PermanentSafeguard[] {
  return [
    {
      title: 'Protect Existing Mature Canopy ("No Net Canopy Loss" Rule)',
      cadence: 'continuous',
      description: `Never clear mature trees in ${locationName} for road widening without replacing 10× canopy area beforehand—one 30-year-old native tree filters more air than 25 newly planted saplings.`,
    },
    {
      title: 'Lock In Zero-Emission Mobility & Transit Priority',
      cadence: 'annual',
      description:
        'Keep bus lanes, protected cycling paths, and electric freight zones expanding faster than private car ownership so traffic rebounds never erase gains.',
    },
    {
      title: 'Enforce Airshed Carrying-Capacity Caps & Continuous Stack Telemetry',
      cadence: 'continuous',
      description:
        'Require 24/7 public stack emission telemetry on all boilers, kilns, and factories, automatically halting high-emission permits when 24h PM2.5 approaches 35 µg/m³.',
    },
    {
      title: 'Early-Warning Seasonal Action Protocol (Before AQI Spikes)',
      cadence: 'monthly',
      description: `Trigger pre-emptive dust suppression, construction pauses, and open-burn patrols ahead of ${climateZone} dry or low-wind inversion months rather than waiting for hazardous readings.`,
    },
    {
      title: 'Permanent Organic Waste Recovery & Clean Energy Grid',
      cadence: 'continuous',
      description:
        'Maintain 100% municipal composting/biogas collection and reliable clean electricity so households and backup diesel generators never need to burn waste or fossil fuel.',
    },
    {
      title: 'Neighborhood Sensor Audits & School Canopy Maintenance',
      cadence: 'annual',
      description:
        'Publish hyperlocal street-level AQI scorecards every quarter and fund permanent municipal arborists so planted trees survive past year 3.',
    },
  ];
}

export function buildActionPlaybook(params: {
  locationName: string;
  usAqi: number;
  currentPm25?: number;
  population?: number;
  climateZone: ClimateZone;
  sources: SourceAttributionItem[];
  treeIntelligence: TreeIntelligenceReport;
  plantingZones: PlantingZoneFeature[];
}): ActionPlaybook {
  const {
    locationName,
    usAqi,
    currentPm25 = 25,
    population,
    climateZone,
    sources,
    treeIntelligence,
    plantingZones,
  } = params;
  const topSource = sources[0]?.category ?? 'Vehicular Traffic & Transport';
  const topSpeciesNames = treeIntelligence.nativeRecommendedSpecies
    .slice(0, 2)
    .map((s) => `${s.commonName} (${s.scientificName})`)
    .join(' & ');

  const whatToDo = [
    {
      title: 'Deploy Multi-Tier Roadside Vegetative Buffers',
      timeframe: 'immediate-0-6m' as const,
      expectedAqiReductionPercent: 8,
      costTier: 'low' as const,
      owner: 'municipality' as const,
      description: `Plant dense hedge + native canopy rows (${topSpeciesNames}) along major arterial corridors in ${locationName} to trap tailpipe PM2.5 near street level.`,
    },
    {
      title: 'Target Top Emission Source: ' + topSource,
      timeframe: 'medium-1-3y' as const,
      expectedAqiReductionPercent: 24,
      costTier: 'high' as const,
      owner: 'national-gov' as const,
      description: `Enforce low-emission zones, commercial fleet electrification, and continuous stack emissions monitoring targeting ${topSource.toLowerCase()}.`,
    },
    {
      title: 'Strict Dust Suppression & Green Construction Covers',
      timeframe: 'immediate-0-6m' as const,
      expectedAqiReductionPercent: 9,
      costTier: 'low' as const,
      owner: 'industry' as const,
      description: 'Mandate water-mist dust barriers, covered haulage trucks, and mechanized vacuum street sweeping on bare roads.',
    },
    {
      title: 'Clean Cooking, Heating & Zero Open-Waste Burning',
      timeframe: 'medium-1-3y' as const,
      expectedAqiReductionPercent: 18,
      costTier: 'moderate' as const,
      owner: 'municipality' as const,
      description: 'Subsidize induction/electric heating & cooking transitions and deploy decentralized composting/biochar to eliminate trash & biomass burning.',
    },
    {
      title: 'Long-Term Urban Forest & Peri-Urban Windbreak Expansion',
      timeframe: 'long-3-10y' as const,
      expectedAqiReductionPercent: treeIntelligence.requirementAnalysis.estimatedMaxTreeReductionPercent,
      costTier: 'moderate' as const,
      owner: 'citizens' as const,
      description: `Establish ${treeIntelligence.requirementAnalysis.realisticPlantableCapacityTrees.toLocaleString()} native trees across ${treeIntelligence.requirementAnalysis.availablePlantableHectares.toLocaleString()} ha with 3-year drip irrigation contracts.`,
    },
  ];

  const howToDoIt = [
    `Phase 1 (Months 1–6): Deploy hyperlocal low-cost PM2.5 sensors at schools and transit hubs to pinpoint block-level hotspots before committing planting budgets.`,
    `Phase 2 (Months 3–18): Adopt a "Right Tree, Right Place" planting standard for ${climateZone}—mix evergreen dust-trapping hedges (1–2m tall) directly beside curbs with taller native canopy trees behind them so pollutants are filtered rather than trapped under the canopy.`,
    `Phase 3 (Years 1–3): Pair every planting drive with a mandatory 36-month watering, mulching, and survival audit (using greywater drip lines in drier months).`,
    `Phase 4 (Years 1–5): Enforce source controls—congestion pricing or low-emission bus corridors, strict industrial baghouse/scrubber inspections, and zero-tolerance open waste burning.`,
  ];

  const otherWays = [
    {
      title: 'Electrify Buses, Delivery Fleets & Two-Wheelers',
      category: 'transport' as const,
      impactSummary: 'Cuts urban NO₂ and diesel black carbon 3×–5× faster than tree planting.',
    },
    {
      title: 'Industrial Flue-Gas Desulfurization & Particulate Baghouses',
      category: 'industry' as const,
      impactSummary: 'Eliminates up to 95% of point-source SO₂ and fine fly-ash plumes.',
    },
    {
      title: 'Crop-Residue Biochar / Mulching & Municipal Waste Recovery',
      category: 'waste-agriculture' as const,
      impactSummary: 'Prevents seasonal smoke spikes that overwhelm entire regional airsheds.',
    },
    {
      title: 'Cool Roofs, Permeable Pavements & Mechanized Road Washing',
      category: 'energy' as const,
      impactSummary: 'Lowers urban heat (slowing ozone formation) and stops resuspended road dust.',
    },
    {
      title: 'Indoor HEPA Filtration & Clean-Air School Classrooms',
      category: 'indoor-personal' as const,
      impactSummary: 'Immediate personal protection (reduces indoor PM2.5 by 70–90% even when outdoor AQI > 150).',
    },
  ];

  const keepAqiGoodForever = buildPermanentSafeguards(locationName, climateZone);

  const topRecommendations = [
    usAqi > 100
      ? `Prioritize immediate source cuts first: ${locationName}'s current AQI (${usAqi}) cannot be solved by trees alone—combine emission controls with roadside greening.`
      : `Protect ${locationName}'s airshed proactively: expand native canopy buffers along growth corridors before congestion rises.`,
    `Plant native ${topSpeciesNames} across the ${plantingZones.length} mapped expansion zones (${treeIntelligence.requirementAnalysis.realisticPlantableCapacityTrees.toLocaleString()} feasible trees) while protecting existing mature canopy.`,
    `Lock in permanent safeguards: continuous stack monitoring, 100% organic waste recovery, and EV transit priority keep AQI low permanently.`,
  ];

  const costAndRoi = calculateCostAndRoi({
    plantableTrees: treeIntelligence.requirementAnalysis.realisticPlantableCapacityTrees,
    currentPm25,
    targetPm25ReductionFraction: 0.45,
    analysisAreaKm2: treeIntelligence.analysisAreaKm2,
    population,
  });

  return {
    whatToDo,
    howToDoIt,
    whereToDoIt: {
      summary: `Mapped ${treeIntelligence.existingTreeZones.length} existing tree canopy zones alongside ${plantingZones.length} new expansion zones inside the ${treeIntelligence.analysisAreaKm2.toFixed(1)} km² airshed.`,
      zones: plantingZones,
    },
    otherWays,
    keepAqiGoodForever,
    costAndRoi,
    topRecommendations,
  };
}
