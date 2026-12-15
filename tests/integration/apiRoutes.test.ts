import { describe, expect, it, vi, beforeEach } from 'vitest';
import { GET as healthGet } from '@/app/api/health/route';
import { GET as geocodeGet } from '@/app/api/geocode/route';
import { GET as analyzeGet, POST as analyzePost } from '@/app/api/analyze/route';
import { POST as routeAqiPost } from '@/app/api/route-aqi/route';
import { GET as watchlistGet, POST as watchlistPost, DELETE as watchlistDelete } from '@/app/api/watchlist/route';
import { GET as treeGet, POST as treePost, PATCH as treePatch } from '@/app/api/tree-tracker/route';
import { NextRequest } from 'next/server';

vi.mock('@/lib/providers/geocoding', () => ({
  searchLocations: vi.fn(async (q: string) => [
    { name: q, displayName: `${q}, Country`, lat: 51.5, lon: -0.12, countryCode: 'GB' },
  ]),
  reverseGeocode: vi.fn(async (lat: number, lon: number) => ({
    name: 'London',
    displayName: 'London, United Kingdom',
    lat,
    lon,
    country: 'United Kingdom',
    countryCode: 'GB',
  })),
}));

vi.mock('@/lib/providers/airQuality', () => ({
  fetchCurrentAirQualityFast: vi.fn(async () => ({
    currentAqi: {
      usAqi: 68,
      europeanAqi: 42,
      localScales: {
        primaryLocalStandardName: 'UK DAQI (1–10)',
        primaryLocalValue: 3,
        primaryLocalCategory: 'Low',
        usEpaAqi: 68,
        europeanEaqi: 42,
        indiaNaqi: 38,
        chinaAqi: 40,
        ukDaqi: 3,
      },
      category: 'Moderate',
      colorHex: '#f59e0b',
      dominantPollutant: 'pm25',
      pollutants: { pm25: 20, pm10: 36, no2: 24, so2: 6, o3: 48, co: 310 },
      whoPm25Ratio: 4,
      observedAt: '2026-12-14T08:00:00Z',
      sourceLabel: 'Mocked Copernicus CAMS',
      confidence: 'hybrid-reanalysis',
      healthAdvisory: 'Moderate advisory',
    },
    forecast48h: {
      hourly: [{ timeIso: '2026-12-14T09:00:00Z', hourLabel: '12-14 09:00', usAqi: 65, pm25: 19, o3: 45 }],
      bestOutdoorWindow: '12-14 13:00 → 12-14 16:00 UTC',
      worstOutdoorWindow: '12-14 06:00 → 12-14 09:00 UTC',
      peakExpectedAqi48h: 75,
      minExpectedAqi48h: 55,
    },
    baselineHistory: {
      annualSeries: [
        { year: 2022, avgAqi: 72, avgPm25: 22, peakAqi: 110, minAqi: 30, dataType: 'historical-reanalysis' },
        { year: 2025, avgAqi: 68, avgPm25: 20, peakAqi: 100, minAqi: 26, dataType: 'historical-observed' },
      ],
      worstSeason: 'Nov-Jan',
      dataNote: 'Fast baseline',
    },
  })),
  fetchGridCachedHistoricalArchive: vi.fn(async () => ({
    annualSeries: [
      { year: 2022, avgAqi: 72, avgPm25: 22, peakAqi: 110, minAqi: 30, dataType: 'historical-reanalysis' },
      { year: 2023, avgAqi: 70, avgPm25: 21, peakAqi: 105, minAqi: 28, dataType: 'historical-observed' },
      { year: 2024, avgAqi: 69, avgPm25: 20.5, peakAqi: 102, minAqi: 27, dataType: 'historical-observed' },
      { year: 2025, avgAqi: 68, avgPm25: 20, peakAqi: 100, minAqi: 26, dataType: 'historical-observed' },
    ],
    worstSeason: 'Nov-Jan',
    dataNote: 'Mocked archive',
  })),
  fetchWeatherContext: vi.fn(async () => ({
    temperatureC: 11,
    humidityPercent: 72,
    windSpeedKmh: 16,
    windDirectionDeg: 240,
    windCardinal: 'SW',
    precipitationMm: 0.4,
    elevationMeters: 25,
  })),
}));

vi.mock('@/lib/providers/biodiversity', () => ({
  fetchLocalEcologyObservations: vi.fn(async () => ({
    canopyCoverPercent: 24,
    roadDensityScore: 0.65,
    roadAnchors: [{ lat: 51.51, lon: -0.12, name: 'Test Rd' }],
    greenAnchors: [{ lat: 51.508, lon: -0.16, name: 'Hyde Park', kind: 'park' }],
    vulnerableSites: [{ id: 's1', name: 'City School', kind: 'school', lat: 51.505, lon: -0.13, priorityNote: 'Priority' }],
    localTreePhotos: [],
    observedSpecies: [
      {
        scientificName: 'Tilia cordata',
        commonName: 'Linden',
        nativeStatus: 'native',
        pmCaptureScore: 9,
        droughtTolerance: 'moderate',
        notes: 'Mocked GBIF record',
      },
    ],
    biodiversitySource: 'Mocked GBIF',
    spatialSource: 'Mocked OSM',
  })),
}));

vi.mock('@/lib/providers/satelliteCanopy', () => ({
  fetchSatelliteCanopySummary: vi.fn(async () => ({
    provider: 'Mocked Sentinel-2',
    sceneDate: '2026-12-10',
    cloudCoverPercent: 10,
    ndviMean: 0.38,
    vegetationCoverPercent: 26,
    builtUpPercent: 54,
    bareLandPercent: 20,
    method: 'biome-osm-composite',
  })),
}));

describe('API Route Handlers (Integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/health returns 200 ok', async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string };
    expect(body.status).toBe('ok');
  });

  it('GET /api/geocode validates query and returns locations', async () => {
    const badReq = new NextRequest('http://localhost:3000/api/geocode?q=x');
    expect((await geocodeGet(badReq)).status).toBe(400);

    const okReq = new NextRequest('http://localhost:3000/api/geocode?q=London');
    const okRes = await geocodeGet(okReq);
    expect(okRes.status).toBe(200);
    const body = (await okRes.json()) as { results: Array<{ name: string }> };
    expect(body.results[0]?.name).toBe('London');
  });

  it('GET /api/analyze rejects out-of-range coordinates and returns full report', async () => {
    const badReq = new NextRequest('http://localhost:3000/api/analyze?lat=120&lon=0');
    expect((await analyzeGet(badReq)).status).toBe(400);

    const okReq = new NextRequest('http://localhost:3000/api/analyze?lat=51.5074&lon=-0.1278&radiusKm=5');
    const okRes = await analyzeGet(okReq);
    expect(okRes.status).toBe(200);

    const report = (await okRes.json()) as Record<string, unknown>;
    expect(report.currentAqi).toBeDefined();
    expect(report.forecast48h).toBeDefined();
    expect(report.groundSensors).toBeDefined();
    expect(report.windVectors).toBeDefined();
    expect(report.smokeTrajectory).toBeDefined();
    expect(report.vulnerableSites).toBeDefined();

    const fastReq = new NextRequest('http://localhost:3000/api/analyze?lat=48.8566&lon=2.3522&radiusKm=5&phase=fast');
    const fastRes = await analyzeGet(fastReq);
    expect(fastRes.status).toBe(200);
    const fastBody = (await fastRes.json()) as { phase: string };
    expect(fastBody.phase).toBe('fast');
  });

  it('POST /api/route-aqi returns ranked cleanest-air commute routes', async () => {
    const req = new NextRequest('http://localhost:3000/api/route-aqi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fromLat: 51.5,
        fromLon: -0.12,
        toLat: 51.52,
        toLon: -0.1,
        mode: 'foot',
        baselinePm25: 20,
      }),
    });
    const res = await routeAqiPost(req);
    expect(res.status).toBe(200);
    const data = (await res.json()) as { routes: Array<{ isCleanest: boolean }> };
    expect(data.routes.length).toBeGreaterThanOrEqual(2);
    expect(data.routes[0]!.isCleanest).toBe(true);
  });

  it('POST /api/analyze analyzes custom drawn GeoJSON polygons', async () => {
    const req = new NextRequest('http://localhost:3000/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lat: 51.5,
        lon: -0.12,
        radiusKm: 5,
        polygon: {
          type: 'Polygon',
          coordinates: [
            [
              [-0.14, 51.5],
              [-0.11, 51.5],
              [-0.11, 51.52],
              [-0.14, 51.52],
              [-0.14, 51.5],
            ],
          ],
        },
      }),
    });

    const res = await analyzePost(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { isCustomPolygon: boolean };
    expect(body.isCustomPolygon).toBe(true);
  });

  it('Watchlist API creates, lists, and deletes saved locations', async () => {
    const postReq = new NextRequest('http://localhost:3000/api/watchlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'London',
        displayName: 'London, UK',
        countryCode: 'GB',
        lat: 51.507,
        lon: -0.128,
        alertThresholdAqi: 90,
        lastUsAqi: 68,
      }),
    });
    const postRes = await watchlistPost(postReq);
    expect(postRes.status).toBe(201);
    const created = (await postRes.json()) as { item: { id: string } };

    const listRes = await watchlistGet();
    expect(listRes.status).toBe(200);
    const listed = (await listRes.json()) as { items: Array<{ id: string }> };
    expect(listed.items.some((i) => i.id === created.item.id)).toBe(true);

    const delReq = new NextRequest(`http://localhost:3000/api/watchlist?id=${created.item.id}`);
    expect((await watchlistDelete(delReq)).status).toBe(200);
  });

  it('Tree Tracker API logs plantings and updates survival rates', async () => {
    const postReq = new NextRequest('http://localhost:3000/api/tree-tracker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locationName: 'London',
        speciesName: 'Small-Leaved Linden',
        treeCount: 40,
        plantedBy: 'Camden Green Team',
        lat: 51.51,
        lon: -0.13,
      }),
    });
    const postRes = await treePost(postReq);
    expect(postRes.status).toBe(201);
    const created = (await postRes.json()) as { item: { id: string } };

    const listRes = await treeGet(new NextRequest('http://localhost:3000/api/tree-tracker'));
    const listed = (await listRes.json()) as { items: Array<{ id: string }> };
    expect(listed.items.some((i) => i.id === created.item.id)).toBe(true);

    const patchReq = new NextRequest('http://localhost:3000/api/tree-tracker', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: created.item.id, survivalPercent: 85 }),
    });
    const patchRes = await treePatch(patchReq);
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as { item: { survivalPercent: number } };
    expect(patched.item.survivalPercent).toBe(85);
  });
});
