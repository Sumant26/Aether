import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import maplibregl from 'maplibre-gl';
import HomePage from '@/app/page';
import { AirQualityMap } from '@/components/AirQualityMap';
import { AqiHeaderCard } from '@/components/AqiHeaderCard';
import { CityComparisonPanel } from '@/components/CityComparisonPanel';
import { CleanRoutePanel } from '@/components/CleanRoutePanel';
import { CommunityAndWatchlistPanel } from '@/components/CommunityAndWatchlistPanel';
import { Forecast48hAndHepaPanel } from '@/components/Forecast48hAndHepaPanel';
import { TreeIntelligencePanel } from '@/components/TreeIntelligencePanel';
import { ActionPlaybookPanel } from '@/components/ActionPlaybookPanel';
import { PolicyAndCompaniesPanel } from '@/components/PolicyAndCompaniesPanel';
import { TargetAqiPlanner } from '@/components/TargetAqiPlanner';
import { WhatIfSimulator } from '@/components/WhatIfSimulator';
import { buildMarkdownReport } from '@/components/ExportReportButton';
import { useAetherStore } from '@/store/useAetherStore';
import type { LocationAnalysisReport } from '@/types/aether';

const MOCK_REPORT: LocationAnalysisReport = {
  phase: 'complete',
  location: {
    name: 'Tokyo',
    displayName: 'Tokyo, Japan',
    lat: 35.6762,
    lon: 139.6503,
    country: 'Japan',
    countryCode: 'JP',
    admin1: 'Tokyo',
  },
  radiusKm: 5,
  isCustomPolygon: false,
  boundaryGeoJson: {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [[[139.6, 35.6], [139.7, 35.6], [139.7, 35.7], [139.6, 35.7], [139.6, 35.6]]],
    },
  },
  currentAqi: {
    usAqi: 42,
    europeanAqi: 28,
    localScales: {
      primaryLocalStandardName: 'US EPA AQI',
      primaryLocalValue: 42,
      primaryLocalCategory: 'Good',
      usEpaAqi: 42,
      europeanEaqi: 28,
      indiaNaqi: 25,
      chinaAqi: 22,
      ukDaqi: 1,
    },
    category: 'Good',
    colorHex: '#10b981',
    dominantPollutant: 'pm25',
    pollutants: { pm25: 7.5, pm10: 14.2, no2: 18.1, so2: 3.2, o3: 44.0, co: 240 },
    whoPm25Ratio: 1.5,
    observedAt: '2026-12-14T08:00:00Z',
    sourceLabel: 'Copernicus CAMS',
    confidence: 'hybrid-reanalysis',
    healthAdvisory: 'Air quality is satisfactory.',
  },
  forecast48h: {
    hourly: [
      { timeIso: '2026-12-14T09:00:00Z', hourLabel: '12-14 09:00', usAqi: 42, pm25: 7.5, o3: 44 },
      { timeIso: '2026-12-14T12:00:00Z', hourLabel: '12-14 12:00', usAqi: 36, pm25: 6.2, o3: 48 },
    ],
    bestOutdoorWindow: '12-14 12:00 → 12-14 15:00 UTC (avg ~36 AQI)',
    worstOutdoorWindow: '12-14 06:00 → 12-14 09:00 UTC (avg ~48 AQI)',
    peakExpectedAqi48h: 48,
    minExpectedAqi48h: 36,
  },
  historicalTrends: {
    annualSeries: [
      { year: 2024, avgAqi: 46, avgPm25: 8.2, peakAqi: 80, minAqi: 20, dataType: 'historical-observed' },
      { year: 2025, avgAqi: 42, avgPm25: 7.5, peakAqi: 75, minAqi: 18, dataType: 'historical-observed' },
    ],
    percentChange5Year: -8.7,
    trendDirection: 'improving',
    worstSeason: 'Spring dust',
    dataNote: 'CAMS archive',
  },
  futureProjection: {
    bauSeries: [
      { year: 2030, avgAqi: 40, avgPm25: 7.1, peakAqi: 65, minAqi: 15, dataType: 'projected-bau' },
    ],
    recommendedInterventionSeries: [
      { year: 2030, avgAqi: 28, avgPm25: 5.0, peakAqi: 45, minAqi: 12, dataType: 'projected-intervention' },
    ],
    projected2030BauAqi: 40,
    projected2035BauAqi: 38,
    methodology: 'Linear trend',
  },
  sourceAttribution: [
    { category: 'Vehicular Traffic & Transport', sharePercent: 50, confidence: 'estimated', explanation: 'Urban traffic' },
    { category: 'Industrial & Power Generation', sharePercent: 50, confidence: 'estimated', explanation: 'Port & industry' },
  ],
  groundSensors: [
    {
      id: 'gs1',
      name: 'Shinjuku Monitor',
      lat: 35.69,
      lon: 139.7,
      distanceKm: 1.4,
      pm25: 8.1,
      usAqi: 44,
      provider: 'CAMS Grid',
      sensorType: 'grid-sample',
      lastUpdated: '2026-12-14T08:00:00Z',
    },
  ],
  windVectors: [
    { id: 'w1', fromLat: 35.67, fromLon: 139.65, toLat: 35.68, toLon: 139.66, speedKmh: 12, directionDeg: 45 },
  ],
  fireHotspots: [],
  smokeTrajectory: {
    hasIncomingPlume: false,
    arrivalSummary: 'Clean upwind airshed — no active smoke or dust plume approaching.',
  },
  vulnerableSites: [
    { id: 'v1', name: 'Tokyo Elementary', kind: 'school', lat: 35.68, lon: 139.65, priorityNote: 'School buffer' },
  ],
  governmentInitiatives: [
    {
      title: 'Air Pollution Control Act',
      scope: 'national',
      status: 'enforced',
      summary: 'Strict diesel limits',
      sourceUrl: 'https://www.env.go.jp/en/air/',
      verifiedDate: '2026-01-15',
    },
  ],
  privateInitiatives: [
    {
      organization: 'OpenAQ',
      sector: 'Data',
      scope: 'global',
      actionSummary: 'Open data',
      whatTheyCanDoNext: 'Expand street-level calibration.',
      websiteUrl: 'https://openaq.org/',
      verifiedDate: '2026-01-15',
    },
  ],
  corporateOpportunities: [
    {
      title: 'Electrify Delivery Fleets',
      sector: 'Logistics',
      impact: 'Cuts diesel PM2.5',
      howToImplement: 'Depot EV charging',
    },
  ],
  treeIntelligence: {
    analysisAreaKm2: 78.5,
    canopyCoverPercent: 25,
    estimatedTreeCount: 516000,
    estimatedTreeCountRange: [370000, 680000],
    estimationMethod: 'Canopy estimate',
    satelliteSummary: {
      provider: 'Sentinel-2 L2A',
      sceneDate: '2026-12-10',
      cloudCoverPercent: 12,
      ndviMean: 0.37,
      vegetationCoverPercent: 25,
      builtUpPercent: 55,
      bareLandPercent: 20,
      method: 'stac-scene-metadata',
    },
    localTreePhotos: [
      {
        id: 'ltp1',
        scientificName: 'Zelkova serrata',
        commonName: 'Japanese Zelkova',
        imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/zelkova.jpg',
        caption: 'Photographed near Tokyo',
        sourceLabel: 'GBIF Field Observation',
      },
    ],
    existingTreeZones: [
      {
        id: 'et1',
        label: 'Yoyogi Park (park)',
        source: 'osm-park-forest',
        areaHectares: 54,
        estimatedTrees: 18500,
        bbox: [139.69, 35.67, 139.7, 35.68],
        satelliteSnapshotUrl: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=139.68,35.66,139.71,35.69&bboxSR=4326&size=480,280&format=jpg&f=image',
        geometry: {
          type: 'Polygon',
          coordinates: [[[139.69, 35.67], [139.7, 35.67], [139.7, 35.68], [139.69, 35.68], [139.69, 35.67]]],
        },
      },
    ],
    observedSpecies: [
      {
        scientificName: 'Ginkgo biloba',
        commonName: 'Ginkgo',
        nativeStatus: 'naturalized',
        pmCaptureScore: 8,
        droughtTolerance: 'high',
        notes: 'Urban street tree',
      },
    ],
    nativeRecommendedSpecies: [
      {
        scientificName: 'Zelkova serrata',
        commonName: 'Japanese Zelkova',
        nativeStatus: 'native',
        pmCaptureScore: 9,
        droughtTolerance: 'moderate',
        notes: 'Dense urban shade canopy',
      },
    ],
    speciesToAvoid: [{ name: 'High-pollen cedar', reason: 'Allergen load' }],
    oneTreeImpact: {
      pm25RemovedGramsPerYear: 95,
      gaseousPollutantsGramsPerYear: 620,
      co2SequesteredKgPerYear: 16.5,
      coolingEffectWattsEquiv: 1100,
      maturityYearsRequired: 8,
      methodologyNote: 'i-Tree Eco',
    },
    requirementAnalysis: {
      theoreticalTreesToOffset10PercentPm25: 500000,
      theoreticalTreesToOffsetLocalAnnualPm25Load: 5000000,
      realisticPlantableCapacityTrees: 110000,
      availablePlantableHectares: 392,
      estimatedMaxTreeReductionPercent: 1.8,
      treeVsSourceGapExplanation: 'Combine planting with transport cuts.',
      survivabilityRisk: 'low',
    },
  },
  actionPlaybook: {
    whatToDo: [
      {
        title: 'Roadside Buffers',
        timeframe: 'immediate-0-6m',
        expectedAqiReductionPercent: 8,
        costTier: 'low',
        owner: 'municipality',
        description: 'Plant roadside hedges.',
      },
    ],
    howToDoIt: ['Phase 1: Deploy street sensors.'],
    whereToDoIt: {
      summary: 'Existing canopy + 4 expansion zones mapped',
      zones: [
        {
          id: 'z1',
          label: 'Shinjuku Arterial Buffer',
          zoneType: 'roadside-buffer',
          priorityScore: 95,
          areaHectares: 45,
          estimatedTrees: 12600,
          recommendedTrees: ['Japanese Zelkova (Zelkova serrata)'],
          rationale: 'High traffic corridor',
          bbox: [139.68, 35.68, 139.7, 35.7],
          satelliteSnapshotUrl: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=139.67,35.67,139.71,35.71&bboxSR=4326&size=480,280&format=jpg&f=image',
          geometry: {
            type: 'Polygon',
            coordinates: [[[139.68, 35.68], [139.7, 35.68], [139.7, 35.7], [139.68, 35.7], [139.68, 35.68]]],
          },
        },
      ],
    },
    otherWays: [
      { title: 'Electrify Buses', category: 'transport', impactSummary: 'Cuts NO2 fast.' },
    ],
    keepAqiGoodForever: [
      {
        title: 'Protect Mature Canopy',
        cadence: 'continuous',
        description: 'No net canopy loss policy.',
      },
    ],
    costAndRoi: {
      estimatedTreeProgramUsd: 2640000,
      estimatedTransitAndIndustryUsd: 14500000,
      totalInterventionBudgetUsd: 17140000,
      estimatedLifeYearsGainedPerResident: 0.45,
      estimatedAnnualHealthSavingsUsd: 18500000,
      paybackYearsEstimate: 0.9,
      methodologyNote: 'AQLI benchmark',
    },
    topRecommendations: ['Expand native buffers along arterial roads.'],
  },
  otherDetails: {
    climateZone: 'Humid Subtropical',
    weather: {
      temperatureC: 14,
      humidityPercent: 60,
      windSpeedKmh: 12,
      windDirectionDeg: 180,
      windCardinal: 'S',
      precipitationMm: 0,
    },
    inversionRisk: 'low',
    transboundaryNote: 'Prevailing southerly winds.',
    healthImpact: {
      cigarettesEquivalentPerDay: 0.3,
      whoGuidelineExceedanceText: '1.5x WHO',
      sensitiveGroupGuidance: 'Safe for most',
    },
    dataProvenance: {
      aqiSource: 'Copernicus CAMS',
      biodiversitySource: 'GBIF',
      spatialSource: 'OSM + Turf.js',
      policySource: 'Verified Registry',
      satelliteSource: 'Sentinel-2 L2A',
      generatedAt: '2026-12-14T08:00:00Z',
      cacheHit: false,
    },
  },
};

describe('Dashboard React Components', () => {
  it('renders AqiHeaderCard with current AQI, local scale, and pollutants', () => {
    render(<AqiHeaderCard report={MOCK_REPORT} />);
    expect(screen.getByText('Tokyo, Japan')).toBeInTheDocument();
    expect(screen.getByText('Most Elevated Pollutants in Tokyo')).toBeInTheDocument();
    expect(screen.getAllByText(/42/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Good')).toBeInTheDocument();
    expect(screen.getByText('7.5 µg/m³')).toBeInTheDocument();
  });

  it('renders Forecast48hAndHepaPanel and calculates room CADR dynamically', () => {
    render(<Forecast48hAndHepaPanel report={MOCK_REPORT} />);
    expect(screen.getByText('48-Hour Hourly Planner')).toBeInTheDocument();
    const areaSlider = screen.getByLabelText('Room Floor Area') as HTMLInputElement;
    fireEvent.change(areaSlider, { target: { value: '50' } });
    expect(screen.getByText(/560 m³\/h/)).toBeInTheDocument();
  });

  it('renders TreeIntelligencePanel with satellite NDVI, tree photos, aerial zone views, and native species', () => {
    render(<TreeIntelligencePanel report={MOCK_REPORT} />);
    expect(screen.getByText('516,000')).toBeInTheDocument();
    expect(screen.getByText('Sentinel-2 L2A')).toBeInTheDocument();
    expect(screen.getByText('Photographed near Tokyo')).toBeInTheDocument();
    expect(screen.getByAltText('Aerial view of Yoyogi Park (park)', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('Yoyogi Park (park)')).toBeInTheDocument();
    expect(screen.getByText('How Trees Should Be Planted in Tokyo')).toBeInTheDocument();
    expect(screen.getByText(/2-Tier Curb Hedge \+ Staggered Canopy/)).toBeInTheDocument();
    expect(screen.getAllByText('Japanese Zelkova').length).toBeGreaterThanOrEqual(1);
  });

  it('renders ActionPlaybookPanel with budget/ROI, permanent safeguards, and zone selection', () => {
    render(<ActionPlaybookPanel report={MOCK_REPORT} />);
    expect(screen.getByText('Budget & Health ROI Estimate')).toBeInTheDocument();
    expect(screen.getByText('Protect Mature Canopy')).toBeInTheDocument();
    const zoneBtn = screen.getByText('Shinjuku Arterial Buffer');
    fireEvent.click(zoneBtn);
    expect(screen.getByText('Roadside Buffers')).toBeInTheDocument();
  });

  it('renders PolicyAndCompaniesPanel, CityComparisonPanel, and CommunityAndWatchlistPanel', () => {
    render(<PolicyAndCompaniesPanel report={MOCK_REPORT} />);
    expect(screen.getByText('Air Pollution Control Act')).toBeInTheDocument();
    expect(screen.getByText('Electrify Delivery Fleets')).toBeInTheDocument();

    render(<CityComparisonPanel report={MOCK_REPORT} />);
    expect(screen.getByText('Compare vs London')).toBeInTheDocument();

    render(<CommunityAndWatchlistPanel report={MOCK_REPORT} />);
    expect(screen.getByText('Saved Watchlist & AQI Spike Alerts')).toBeInTheDocument();
    expect(screen.getByText('Citizen Tree-Survival Tracker')).toBeInTheDocument();
  });

  it('renders WhatIfSimulator and updates slider and arbitrary custom tree count values', () => {
    render(<WhatIfSimulator report={MOCK_REPORT} />);
    const slider = screen.getByLabelText('EV & Clean Transit Shift') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '85' } });
    expect(screen.getByText('85%')).toBeInTheDocument();

    const customTrees = screen.getByLabelText('Custom trees planted count') as HTMLInputElement;
    fireEvent.change(customTrees, { target: { value: '2500000' } });
    expect(useAetherStore.getState().simulation.treesToPlant).toBe(2_500_000);
  });

  it('builds a clean Markdown export report including safeguards', () => {
    const md = buildMarkdownReport(MOCK_REPORT);
    expect(md).toContain('# Aether Air Quality & Action Brief — Tokyo, Japan');
    expect(md).toContain('**US AQI:** 42 (Good)');
    expect(md).toContain('Keep AQI Permanently Good');
  });

  it('initializes AirQualityMap with Satellite toggle, Draw Area, Sensors, Schools, and tree toggles', () => {
    render(<AirQualityMap />);
    expect(screen.getByRole('button', { name: 'Satellite' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Draw Area' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Existing Trees' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add Trees Here' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /After Planting/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sensors' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Schools' })).toBeInTheDocument();
    expect(maplibregl.Map).toHaveBeenCalledWith(
      expect.objectContaining({
        style: 'https://tiles.openfreemap.org/styles/positron',
      })
    );
  });

  it('renders full HomePage, switches all 6 tabs, and toggles dark mode cleanly', () => {
    useAetherStore.setState({
      report: MOCK_REPORT,
      loading: false,
      error: null,
      activeTab: 'overview',
      theme: 'light',
      analyzeCoordinates: vi.fn(async () => {}),
      loadWatchlist: vi.fn(async () => {}),
      loadTreePlantings: vi.fn(async () => {}),
    });

    render(<HomePage />);
    expect(screen.getAllByText('Tokyo, Japan').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('What Affected AQI Over the Years in Tokyo')).toBeInTheDocument();
    expect(screen.getByText('What We Can Do About It')).toBeInTheDocument();
    expect(screen.getByText('Complete Year-by-Year AQI Record (2024–2030)')).toBeInTheDocument();
    expect(screen.getByText('AQI Across All Locations in Tokyo')).toBeInTheDocument();
    expect(screen.getByText('Shinjuku Monitor')).toBeInTheDocument();
    expect(screen.getByText('What Cities With Similar AQI Did to Clean Their Air')).toBeInTheDocument();
    expect(screen.getByText(/If .* trees planted:/)).toBeInTheDocument();

    fireEvent.click(screen.getByText('Trees & Species'));
    expect(screen.getByText('Yoyogi Park (park)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Industrial' }));
    expect(screen.queryByText('Shinjuku Arterial Buffer')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'All Zones' }));
    expect(screen.getByText('Shinjuku Arterial Buffer')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Actions & Keep AQI Good'));
    expect(screen.getByText('Protect Mature Canopy')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'High' }));
    expect(screen.getByText('No actions match these filters. Try resetting timeframe, cost, or owner.')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Gov & Private Companies'));
    expect(screen.getByText('Electrify Delivery Fleets')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Filter policies and companies'), {
      target: { value: 'Zero' },
    });
    expect(screen.getByText('No private initiatives match those filters.')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Clean Route'));
    expect(screen.getByText('Find Cleanest Route')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Compare Cities'));
    expect(screen.getByText('Compare vs London')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Watchlist & Tracker'));
    expect(screen.getByText('Citizen Tree-Survival Tracker')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'es' } });
    expect(useAetherStore.getState().language).toBe('es');

    fireEvent.click(screen.getByLabelText('Switch to dark mode'));
    expect(useAetherStore.getState().theme).toBe('dark');
  });

  it('renders CleanRoutePanel cleanly and updates origin when location changes', () => {
    const { rerender } = render(<CleanRoutePanel report={MOCK_REPORT} />);
    expect(screen.getByText('Find Cleanest Route')).toBeInTheDocument();
    expect((screen.getByLabelText('Origin Latitude') as HTMLInputElement).value).toBe('35.6762');

    const movedReport: LocationAnalysisReport = {
      ...MOCK_REPORT,
      location: {
        ...MOCK_REPORT.location,
        name: 'Osaka',
        displayName: 'Osaka, Japan',
        lat: 34.6937,
        lon: 135.5023,
      },
    };
    rerender(<CleanRoutePanel report={movedReport} />);
    expect((screen.getByLabelText('Origin Latitude') as HTMLInputElement).value).toBe('34.6937');
  });

  it('renders TargetAqiPlanner, solves custom AQI -> goal AQI, and applies plan to simulator & map', () => {
    render(<TargetAqiPlanner report={MOCK_REPORT} />);
    const startInput = screen.getByLabelText('Starting or custom AQI') as HTMLInputElement;
    const goalInput = screen.getByLabelText('Target goal AQI') as HTMLInputElement;

    fireEvent.change(startInput, { target: { value: '146' } });
    fireEvent.change(goalInput, { target: { value: '5' } });
    expect(screen.getByText(/How to Bridge the Remaining Gap/)).toBeInTheDocument();

    fireEvent.change(startInput, { target: { value: '200' } });
    fireEvent.change(goalInput, { target: { value: '50' } });
    expect(screen.getByText(/Trees & Land Required/)).toBeInTheDocument();
    expect(screen.getByText(/Species & Locations Required/)).toBeInTheDocument();
    expect(screen.getByText(/Sensors & Indoor Gear Required/)).toBeInTheDocument();
    expect(screen.getByText(/Policies & Safeguards Required/)).toBeInTheDocument();
    expect(screen.getByLabelText('Switch location for AQI requirements')).toBeInTheDocument();
    expect(screen.getByText(/Electrify Buses, 2\/3-Wheelers & Freight/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Apply Plan to Simulator & Map/ }));
    expect(useAetherStore.getState().previewAfterPlanting).toBe(true);
    expect(useAetherStore.getState().simulation.treesToPlant).toBeGreaterThan(0);
  });
});
