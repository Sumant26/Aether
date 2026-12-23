export type AqiCategory =
  | 'Good'
  | 'Moderate'
  | 'Unhealthy for Sensitive Groups'
  | 'Unhealthy'
  | 'Very Unhealthy'
  | 'Hazardous';

export type ClimateZone =
  | 'Tropical Wet'
  | 'Tropical Savanna'
  | 'Arid / Semi-Arid'
  | 'Mediterranean'
  | 'Temperate Maritime / Continental'
  | 'Humid Subtropical'
  | 'Boreal / Subarctic'
  | 'Alpine / Highland';

export type PollutionSourceCategory =
  | 'Vehicular Traffic & Transport'
  | 'Industrial & Power Generation'
  | 'Residential Heating & Cooking'
  | 'Agriculture & Biomass Burning'
  | 'Construction & Road Dust'
  | 'Natural Dust / Wildfire Smoke';

export interface GeoLocation {
  name: string;
  displayName: string;
  lat: number;
  lon: number;
  country?: string;
  countryCode?: string;
  admin1?: string;
  elevationMeters?: number;
  population?: number;
  timezone?: string;
}

export interface PollutantSnapshot {
  pm25: number;
  pm10: number;
  no2: number;
  so2: number;
  o3: number;
  co: number;
}

export interface LocalAqiScales {
  primaryLocalStandardName: string;
  primaryLocalValue: number;
  primaryLocalCategory: string;
  usEpaAqi: number;
  europeanEaqi: number;
  indiaNaqi: number;
  chinaAqi: number;
  ukDaqi: number; // 1 to 10
}

export interface CurrentAqiReport {
  usAqi: number;
  europeanAqi: number;
  localScales: LocalAqiScales;
  category: AqiCategory;
  colorHex: string;
  dominantPollutant: keyof PollutantSnapshot;
  pollutants: PollutantSnapshot;
  whoPm25Ratio: number;
  observedAt: string;
  sourceLabel: string;
  confidence: 'high-ground-sensor' | 'hybrid-reanalysis' | 'satellite-model';
  healthAdvisory: string;
}

export interface HourlyForecastPoint {
  timeIso: string;
  hourLabel: string;
  usAqi: number;
  pm25: number;
  o3: number;
}

export interface Forecast48hReport {
  hourly: HourlyForecastPoint[];
  bestOutdoorWindow: string;
  worstOutdoorWindow: string;
  peakExpectedAqi48h: number;
  minExpectedAqi48h: number;
}

export interface GroundSensorStation {
  id: string;
  name: string;
  lat: number;
  lon: number;
  distanceKm: number;
  pm25: number;
  usAqi: number;
  provider: string;
  sensorType: 'reference-grade' | 'low-cost-community' | 'grid-sample';
  lastUpdated: string;
}

export interface WindVectorPoint {
  id: string;
  fromLat: number;
  fromLon: number;
  toLat: number;
  toLon: number;
  speedKmh: number;
  directionDeg: number;
}

export interface FireSmokeHotspot {
  id: string;
  lat: number;
  lon: number;
  distanceKm: number;
  bearingDeg: number;
  upwindOfTarget: boolean;
  brightnessKelvin: number;
  estimatedArrivalHours: number;
  source: string;
}

export interface SmokeTrajectoryReport {
  hasIncomingPlume: boolean;
  arrivalSummary: string;
  estimatedArrivalHours?: number;
  coneGeoJson?: GeoJSON.Polygon;
}

export interface CommuteRouteOption {
  id: string;
  label: string;
  distanceKm: number;
  durationMin: number;
  estimatedAvgPm25: number;
  exposureScore: number; // lower is cleaner
  canopyShadePercent: number;
  isCleanest: boolean;
  geometry: GeoJSON.LineString;
}

export interface VulnerableSite {
  id: string;
  name: string;
  kind: 'school' | 'hospital' | 'clinic' | 'kindergarten';
  lat: number;
  lon: number;
  priorityNote: string;
}

export interface SatelliteCanopySummary {
  provider: string;
  sceneDate: string;
  cloudCoverPercent: number;
  ndviMean: number; // -1 to 1
  vegetationCoverPercent: number;
  builtUpPercent: number;
  bareLandPercent: number;
  method: 'sentinel-stac-cog' | 'stac-scene-metadata' | 'biome-osm-composite';
}

export interface AnnualAqiPoint {
  year: number;
  avgAqi: number;
  avgPm25: number;
  peakAqi: number;
  minAqi: number;
  dataType: 'historical-observed' | 'historical-reanalysis' | 'projected-bau' | 'projected-intervention';
  confidenceInterval?: [number, number];
}

export interface HistoricalTrendsReport {
  annualSeries: AnnualAqiPoint[];
  percentChange5Year: number;
  trendDirection: 'improving' | 'worsening' | 'stable';
  worstSeason: string;
  dataNote: string;
  affectedByFactors?: string[];
  whatWeCanDoSummary?: string[];
}

export interface FutureProjectionReport {
  bauSeries: AnnualAqiPoint[];
  recommendedInterventionSeries: AnnualAqiPoint[];
  projected2030BauAqi: number;
  projected2035BauAqi: number;
  methodology: string;
}

export interface SourceAttributionItem {
  category: PollutionSourceCategory;
  sharePercent: number;
  confidence: 'measured' | 'estimated';
  explanation: string;
}

export interface TreeSpeciesInfo {
  scientificName: string;
  commonName: string;
  nativeStatus: 'native' | 'naturalized' | 'observed-non-native';
  pmCaptureScore: number;
  droughtTolerance: 'low' | 'moderate' | 'high';
  vocWarning?: string;
  notes: string;
  imageUrl?: string;
}

export interface LocalTreePhoto {
  id: string;
  scientificName: string;
  commonName: string;
  imageUrl: string;
  lat?: number;
  lon?: number;
  caption: string;
  sourceLabel: string;
}

export interface ExistingTreeZoneFeature {
  id: string;
  label: string;
  source: 'osm-park-forest' | 'canopy-estimate';
  areaHectares: number;
  estimatedTrees: number;
  bbox: [number, number, number, number];
  satelliteSnapshotUrl: string;
  geometry: GeoJSON.Polygon;
}

export interface OneTreeImpact {
  pm25RemovedGramsPerYear: number;
  gaseousPollutantsGramsPerYear: number;
  co2SequesteredKgPerYear: number;
  coolingEffectWattsEquiv: number;
  maturityYearsRequired: number;
  methodologyNote: string;
}

export interface TreeRequirementAnalysis {
  theoreticalTreesToOffset10PercentPm25: number;
  theoreticalTreesToOffsetLocalAnnualPm25Load: number;
  realisticPlantableCapacityTrees: number;
  availablePlantableHectares: number;
  estimatedMaxTreeReductionPercent: number;
  treeVsSourceGapExplanation: string;
  survivabilityRisk: 'low' | 'moderate' | 'high';
}

export interface TreeIntelligenceReport {
  analysisAreaKm2: number;
  canopyCoverPercent: number;
  estimatedTreeCount: number;
  estimatedTreeCountRange: [number, number];
  estimationMethod: string;
  satelliteSummary: SatelliteCanopySummary;
  localTreePhotos: LocalTreePhoto[];
  existingTreeZones: ExistingTreeZoneFeature[];
  observedSpecies: TreeSpeciesInfo[];
  nativeRecommendedSpecies: TreeSpeciesInfo[];
  speciesToAvoid: { name: string; reason: string }[];
  oneTreeImpact: OneTreeImpact;
  requirementAnalysis: TreeRequirementAnalysis;
}

export interface GovernmentInitiative {
  title: string;
  scope: 'city' | 'national' | 'global-framework';
  status: 'active' | 'planned' | 'enforced';
  summary: string;
  targetYear?: number;
  sourceUrl: string;
  verifiedDate: string;
}

export interface PrivateInitiative {
  organization: string;
  sector: string;
  scope: 'local' | 'national' | 'global';
  actionSummary: string;
  whatTheyCanDoNext: string;
  websiteUrl: string;
  verifiedDate: string;
}

export interface CorporateOpportunity {
  title: string;
  sector: string;
  impact: string;
  howToImplement: string;
}

export interface PlantingZoneFeature {
  id: string;
  label: string;
  zoneType:
    | 'roadside-buffer'
    | 'industrial-belt'
    | 'urban-heat-park'
    | 'school-hospital-shield'
    | 'community-garden'
    | 'peri-urban-greenbelt';
  priorityScore: number;
  areaHectares: number;
  estimatedTrees: number;
  recommendedTrees: string[];
  rationale: string;
  bbox: [number, number, number, number];
  satelliteSnapshotUrl: string;
  geometry: GeoJSON.Polygon;
}

export interface ActionStep {
  title: string;
  timeframe: 'immediate-0-6m' | 'medium-1-3y' | 'long-3-10y';
  expectedAqiReductionPercent: number;
  costTier: 'low' | 'moderate' | 'high';
  owner: 'citizens' | 'municipality' | 'industry' | 'national-gov';
  description: string;
}

export interface PermanentSafeguard {
  title: string;
  cadence: 'continuous' | 'monthly' | 'annual';
  description: string;
}

export interface CostAndRoiBreakdown {
  estimatedTreeProgramUsd: number;
  estimatedTransitAndIndustryUsd: number;
  totalInterventionBudgetUsd: number;
  estimatedLifeYearsGainedPerResident: number; // AQLI methodology
  estimatedAnnualHealthSavingsUsd: number;
  paybackYearsEstimate: number;
  methodologyNote: string;
}

export interface ActionPlaybook {
  whatToDo: ActionStep[];
  howToDoIt: string[];
  whereToDoIt: {
    summary: string;
    zones: PlantingZoneFeature[];
  };
  otherWays: {
    title: string;
    category: 'transport' | 'energy' | 'industry' | 'waste-agriculture' | 'indoor-personal';
    impactSummary: string;
  }[];
  keepAqiGoodForever: PermanentSafeguard[];
  costAndRoi: CostAndRoiBreakdown;
  topRecommendations: string[];
}

export interface OtherDetailsReport {
  climateZone: ClimateZone;
  weather: {
    temperatureC: number;
    humidityPercent: number;
    windSpeedKmh: number;
    windDirectionDeg: number;
    windCardinal: string;
    precipitationMm: number;
  };
  inversionRisk: 'low' | 'moderate' | 'high';
  transboundaryNote: string;
  healthImpact: {
    cigarettesEquivalentPerDay: number;
    whoGuidelineExceedanceText: string;
    sensitiveGroupGuidance: string;
  };
  dataProvenance: {
    aqiSource: string;
    biodiversitySource: string;
    spatialSource: string;
    policySource: string;
    satelliteSource: string;
    generatedAt: string;
    cacheHit: boolean;
  };
}

export interface LocationAnalysisReport {
  phase: 'fast' | 'complete';
  location: GeoLocation;
  radiusKm: number;
  isCustomPolygon: boolean;
  boundaryGeoJson: GeoJSON.Feature<GeoJSON.Polygon>;
  currentAqi: CurrentAqiReport;
  forecast48h: Forecast48hReport;
  historicalTrends: HistoricalTrendsReport;
  futureProjection: FutureProjectionReport;
  sourceAttribution: SourceAttributionItem[];
  groundSensors: GroundSensorStation[];
  windVectors: WindVectorPoint[];
  fireHotspots: FireSmokeHotspot[];
  smokeTrajectory: SmokeTrajectoryReport;
  vulnerableSites: VulnerableSite[];
  governmentInitiatives: GovernmentInitiative[];
  privateInitiatives: PrivateInitiative[];
  corporateOpportunities: CorporateOpportunity[];
  treeIntelligence: TreeIntelligenceReport;
  actionPlaybook: ActionPlaybook;
  otherDetails: OtherDetailsReport;
}

export interface WatchlistEntry {
  id: string;
  name: string;
  displayName: string;
  countryCode?: string;
  lat: number;
  lon: number;
  alertThresholdAqi: number;
  lastUsAqi?: number;
  createdAt: string;
}

export interface TreePlantingLog {
  id: string;
  locationName: string;
  speciesName: string;
  treeCount: number;
  survivalPercent: number;
  plantedBy: string;
  notes?: string;
  lat: number;
  lon: number;
  plantedAt: string;
  lastCheckedAt: string;
}

export interface SimulationParams {
  treesToPlant: number;
  evAdoptionPercent: number;
  industrialScrubberPercent: number;
  cleanCookingAndWasteBanPercent: number;
  dustControlPercent: number;
}
