'use client';

import { create } from 'zustand';
import { recalculateReportForRadius } from '@/lib/geo/clientRadiusUpdate';
import type { LanguageCode } from '@/lib/i18n/translations';
import type {
  CommuteRouteOption,
  GeoLocation,
  LocationAnalysisReport,
  SimulationParams,
  TreePlantingLog,
  WatchlistEntry,
} from '@/types/aether';

export type DashboardTab =
  | 'overview'
  | 'trees'
  | 'actions'
  | 'policies'
  | 'compare'
  | 'routes'
  | 'community';

export type ThemeMode = 'light' | 'dark';
export type MapBasemapMode = 'street' | 'satellite';

interface AetherState {
  theme: ThemeMode;
  mapMode: MapBasemapMode;
  language: LanguageCode;
  selectedLocation: GeoLocation;
  radiusKm: number;
  report: LocationAnalysisReport | null;
  recentReportsCache: Record<string, LocationAnalysisReport>;
  comparisonReport: LocationAnalysisReport | null;
  comparisonLoading: boolean;
  loading: boolean;
  enrichmentLoading: boolean;
  error: string | null;
  activeTab: DashboardTab;
  selectedZoneId: string | null;
  showExistingTrees: boolean;
  showPlantingZones: boolean;
  showGroundSensors: boolean;
  showWindAndPlumes: boolean;
  showVulnerableSites: boolean;
  previewAfterPlanting: boolean;
  isDrawingPolygon: boolean;
  drawnVertices: Array<[number, number]>;
  watchlist: WatchlistEntry[];
  treePlantings: TreePlantingLog[];
  commuteRoutes: CommuteRouteOption[];
  routeLoading: boolean;
  simulation: SimulationParams;

  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setMapMode: (mode: MapBasemapMode) => void;
  toggleMapMode: () => void;
  setLanguage: (lang: LanguageCode) => void;
  setRadiusKm: (radiusKm: number) => void;
  recalculateRadiusInstant: (radiusKm: number) => void;
  setActiveTab: (tab: DashboardTab) => void;
  setSelectedZoneId: (zoneId: string | null) => void;
  setShowExistingTrees: (show: boolean) => void;
  setShowPlantingZones: (show: boolean) => void;
  setShowGroundSensors: (show: boolean) => void;
  setShowWindAndPlumes: (show: boolean) => void;
  setShowVulnerableSites: (show: boolean) => void;
  setPreviewAfterPlanting: (preview: boolean) => void;
  startDrawingPolygon: () => void;
  cancelDrawingPolygon: () => void;
  addDrawnVertex: (coord: [number, number]) => void;
  finishDrawingPolygon: () => Promise<void>;
  updateSimulation: (patch: Partial<SimulationParams>) => void;
  resetSimulation: () => void;
  prefetchLocation: (loc: GeoLocation) => void;
  analyzeCoordinates: (loc: GeoLocation, radiusOverride?: number) => Promise<void>;
  analyzeCustomPolygon: (polygon: GeoJSON.Polygon) => Promise<void>;
  loadComparisonCity: (loc: GeoLocation) => Promise<void>;
  planCleanRoutes: (input: {
    fromLat: number;
    fromLon: number;
    toLat: number;
    toLon: number;
    mode: 'foot' | 'cycling';
  }) => Promise<void>;
  clearCommuteRoutes: () => void;
  loadWatchlist: () => Promise<void>;
  saveToWatchlist: (alertThresholdAqi: number) => Promise<void>;
  removeFromWatchlist: (id: string) => Promise<void>;
  loadTreePlantings: (lat?: number, lon?: number) => Promise<void>;
  logTreePlanting: (input: {
    speciesName: string;
    treeCount: number;
    plantedBy: string;
    notes?: string;
  }) => Promise<void>;
  updateTreeSurvival: (id: string, survivalPercent: number) => Promise<void>;
}

export const DEFAULT_LOCATION: GeoLocation = {
  name: 'New Delhi',
  displayName: 'New Delhi, Delhi, India',
  lat: 28.6139,
  lon: 77.209,
  country: 'India',
  countryCode: 'IN',
  admin1: 'Delhi',
  population: 32941000,
};

const DEFAULT_SIMULATION: SimulationParams = {
  treesToPlant: 25_000,
  evAdoptionPercent: 45,
  industrialScrubberPercent: 50,
  cleanCookingAndWasteBanPercent: 55,
  dustControlPercent: 50,
};

function makeCoordKey(lat: number, lon: number): string {
  return `${lat.toFixed(3)}:${lon.toFixed(3)}`;
}

function buildAnalyzeUrl(loc: GeoLocation, radiusKm: number, phase: 'fast' | 'complete'): string {
  const url = new URL('/api/analyze', window.location.origin);
  url.searchParams.set('lat', String(loc.lat));
  url.searchParams.set('lon', String(loc.lon));
  url.searchParams.set('radiusKm', String(radiusKm));
  url.searchParams.set('phase', phase);
  const trimmedName = loc.name?.trim();
  const isSyntheticPin =
    !trimmedName || trimmedName.startsWith('Pin (') || trimmedName === 'My Location';
  if (!isSyntheticPin) {
    url.searchParams.set('name', trimmedName);
    if (loc.country) url.searchParams.set('country', loc.country);
    if (loc.countryCode) url.searchParams.set('countryCode', loc.countryCode);
    if (loc.admin1) url.searchParams.set('admin1', loc.admin1);
  }
  return url.toString();
}

let activeAbortController: AbortController | null = null;
const inflightPrefetches = new Set<string>();

export const useAetherStore = create<AetherState>((set, get) => ({
  theme: 'light',
  mapMode: 'street',
  language: 'en',
  selectedLocation: DEFAULT_LOCATION,
  radiusKm: 5,
  report: null,
  recentReportsCache: {},
  comparisonReport: null,
  comparisonLoading: false,
  loading: false,
  enrichmentLoading: false,
  error: null,
  activeTab: 'overview',
  selectedZoneId: null,
  showExistingTrees: true,
  showPlantingZones: true,
  showGroundSensors: true,
  showWindAndPlumes: true,
  showVulnerableSites: true,
  previewAfterPlanting: false,
  isDrawingPolygon: false,
  drawnVertices: [],
  watchlist: [],
  treePlantings: [],
  commuteRoutes: [],
  routeLoading: false,
  simulation: DEFAULT_SIMULATION,

  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
  setMapMode: (mapMode) => set({ mapMode }),
  toggleMapMode: () =>
    set((state) => ({ mapMode: state.mapMode === 'street' ? 'satellite' : 'street' })),
  setLanguage: (language) => set({ language }),
  setRadiusKm: (radiusKm) => set({ radiusKm }),

  // Instant <5ms client-side Turf.js + tree math update with zero network call
  recalculateRadiusInstant: (newRadiusKm) => {
    const current = get().report;
    if (!current) {
      set({ radiusKm: newRadiusKm });
      return;
    }
    const updated = recalculateReportForRadius(current, newRadiusKm);
    const cap = updated.treeIntelligence.requirementAnalysis.realisticPlantableCapacityTrees;
    const coordKey = makeCoordKey(updated.location.lat, updated.location.lon);
    set((state) => ({
      radiusKm: updated.radiusKm,
      report: updated,
      recentReportsCache: {
        ...state.recentReportsCache,
        [coordKey]: updated,
      },
      simulation: {
        ...state.simulation,
        treesToPlant: Math.max(cap > 0 ? Math.min(cap, state.simulation.treesToPlant) : 0, state.simulation.treesToPlant),
      },
    }));
  },

  setActiveTab: (activeTab) => set({ activeTab }),
  setSelectedZoneId: (selectedZoneId) => set({ selectedZoneId }),
  setShowExistingTrees: (showExistingTrees) => set({ showExistingTrees }),
  setShowPlantingZones: (showPlantingZones) => set({ showPlantingZones }),
  setShowGroundSensors: (showGroundSensors) => set({ showGroundSensors }),
  setShowWindAndPlumes: (showWindAndPlumes) => set({ showWindAndPlumes }),
  setShowVulnerableSites: (showVulnerableSites) => set({ showVulnerableSites }),
  setPreviewAfterPlanting: (previewAfterPlanting) => set({ previewAfterPlanting }),

  startDrawingPolygon: () => set({ isDrawingPolygon: true, drawnVertices: [] }),
  cancelDrawingPolygon: () => set({ isDrawingPolygon: false, drawnVertices: [] }),
  addDrawnVertex: (coord) =>
    set((state) => ({ drawnVertices: [...state.drawnVertices, coord] })),

  finishDrawingPolygon: async () => {
    const verts = get().drawnVertices;
    if (verts.length < 3) {
      set({ error: 'Click at least 3 points on the map to form a custom polygon.' });
      return;
    }
    const closed = [...verts, verts[0]!];
    const polygon: GeoJSON.Polygon = { type: 'Polygon', coordinates: [closed] };
    set({ isDrawingPolygon: false, drawnVertices: [] });
    await get().analyzeCustomPolygon(polygon);
  },

  updateSimulation: (patch) =>
    set((state) => ({
      simulation: { ...state.simulation, ...patch },
    })),

  resetSimulation: () => {
    const cap = get().report?.treeIntelligence.requirementAnalysis.realisticPlantableCapacityTrees;
    set({
      simulation: {
        ...DEFAULT_SIMULATION,
        treesToPlant: cap ? Math.min(cap, 250_000) : DEFAULT_SIMULATION.treesToPlant,
      },
    });
  },

  prefetchLocation: (loc) => {
    if (typeof window === 'undefined') return;
    const coordKey = makeCoordKey(loc.lat, loc.lon);
    if (get().recentReportsCache[coordKey] || inflightPrefetches.has(coordKey)) return;

    inflightPrefetches.add(coordKey);
    const radiusKm = get().radiusKm;

    void fetch(buildAnalyzeUrl(loc, radiusKm, 'complete'))
      .then((res) => (res.ok ? (res.json() as Promise<LocationAnalysisReport>) : null))
      .then((data) => {
        if (data) {
          set((state) => ({
            recentReportsCache: {
              ...state.recentReportsCache,
              [coordKey]: data,
            },
          }));
        }
      })
      .catch(() => {})
      .finally(() => {
        inflightPrefetches.delete(coordKey);
      });
  },

  analyzeCoordinates: async (loc, radiusOverride) => {
    const radiusKm = radiusOverride ?? get().radiusKm;
    const coordKey = makeCoordKey(loc.lat, loc.lon);
    const cached = get().recentReportsCache[coordKey];

    // 0 ms instant hit from recent-location cache
    if (cached && cached.phase === 'complete') {
      const adjusted =
        Math.abs(cached.radiusKm - radiusKm) > 0.1
          ? recalculateReportForRadius(cached, radiusKm)
          : cached;
      const cap = adjusted.treeIntelligence.requirementAnalysis.realisticPlantableCapacityTrees;
      set({
        report: adjusted,
        selectedLocation: adjusted.location,
        radiusKm: adjusted.radiusKm,
        loading: false,
        enrichmentLoading: false,
        error: null,
        selectedZoneId: null,
        commuteRoutes: [],
        simulation: {
          ...DEFAULT_SIMULATION,
          treesToPlant: Math.min(cap, 250_000),
        },
      });
      return;
    }

    if (activeAbortController) {
      activeAbortController.abort();
    }
    activeAbortController = new AbortController();
    const signal = activeAbortController.signal;

    set({
      selectedLocation: loc,
      radiusKm,
      loading: true,
      enrichmentLoading: true,
      error: null,
      selectedZoneId: null,
      commuteRoutes: [],
    });

    try {
      // Phase 1: Fast AQI + Weather + 48h Forecast + Policies (<800 ms)
      const fastRes = await fetch(buildAnalyzeUrl(loc, radiusKm, 'fast'), { signal });
      if (!fastRes.ok) {
        const body = (await fastRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || `Request failed (${fastRes.status})`);
      }

      const fastData = (await fastRes.json()) as LocationAnalysisReport;
      const fastCap = fastData.treeIntelligence.requirementAnalysis.realisticPlantableCapacityTrees;

      set({
        report: fastData,
        selectedLocation: fastData.location,
        loading: false,
        enrichmentLoading: fastData.phase !== 'complete',
        error: null,
        simulation: {
          ...DEFAULT_SIMULATION,
          treesToPlant: Math.min(fastCap, 250_000),
        },
      });

      if (fastData.phase === 'complete') {
        set((state) => ({
          recentReportsCache: { ...state.recentReportsCache, [coordKey]: fastData },
        }));
        void get().loadTreePlantings(fastData.location.lat, fastData.location.lon);
        return;
      }

      // Phase 2: Background enrichment (3Y CAMS archive, OSM parks/schools, GBIF photos, Sentinel-2, smoke cone)
      const fullRes = await fetch(buildAnalyzeUrl(loc, radiusKm, 'complete'), { signal });
      if (fullRes.ok) {
        const fullData = (await fullRes.json()) as LocationAnalysisReport;
        const fullCap = fullData.treeIntelligence.requirementAnalysis.realisticPlantableCapacityTrees;
        set((state) => ({
          report: fullData,
          selectedLocation: fullData.location,
          enrichmentLoading: false,
          recentReportsCache: {
            ...state.recentReportsCache,
            [coordKey]: fullData,
            [makeCoordKey(fullData.location.lat, fullData.location.lon)]: fullData,
          },
          simulation: {
            ...state.simulation,
            treesToPlant: Math.min(fullCap, 250_000),
          },
        }));
        void get().loadTreePlantings(fullData.location.lat, fullData.location.lon);
      } else {
        set({ enrichmentLoading: false });
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      set({
        loading: false,
        enrichmentLoading: false,
        error: err instanceof Error ? err.message : 'Unable to analyze location.',
      });
    }
  },

  analyzeCustomPolygon: async (polygon) => {
    const first = polygon.coordinates[0]?.[0];
    if (!first) return;
    set({ loading: true, enrichmentLoading: false, error: null, selectedZoneId: null });

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: first[1],
          lon: first[0],
          radiusKm: get().radiusKm,
          polygon,
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || `Polygon analysis failed (${response.status})`);
      }

      const data = (await response.json()) as LocationAnalysisReport;
      const cap = data.treeIntelligence.requirementAnalysis.realisticPlantableCapacityTrees;
      set({
        report: data,
        selectedLocation: data.location,
        loading: false,
        error: null,
        simulation: {
          ...DEFAULT_SIMULATION,
          treesToPlant: Math.min(cap, 250_000),
        },
      });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : 'Unable to analyze drawn polygon.',
      });
    }
  },

  loadComparisonCity: async (loc) => {
    set({ comparisonLoading: true });
    try {
      const res = await fetch(buildAnalyzeUrl(loc, 5, 'complete'));
      if (res.ok) {
        const data = (await res.json()) as LocationAnalysisReport;
        set({ comparisonReport: data, comparisonLoading: false });
        return;
      }
    } catch {
      // Ignore comparison fetch failures cleanly
    }
    set({ comparisonLoading: false });
  },

  planCleanRoutes: async (input) => {
    set({ routeLoading: true });
    try {
      const res = await fetch('/api/route-aqi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...input,
          baselinePm25: get().report?.currentAqi.pollutants.pm25 ?? 25,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { routes?: CommuteRouteOption[] };
        set({ commuteRoutes: data.routes ?? [], routeLoading: false });
        return;
      }
    } catch {
      // Ignore
    }
    set({ routeLoading: false });
  },

  clearCommuteRoutes: () => set({ commuteRoutes: [] }),

  loadWatchlist: async () => {
    try {
      const res = await fetch('/api/watchlist');
      if (res.ok) {
        const data = (await res.json()) as { items?: WatchlistEntry[] };
        set({ watchlist: data.items ?? [] });
      }
    } catch {}
  },

  saveToWatchlist: async (alertThresholdAqi) => {
    const r = get().report;
    if (!r) return;
    try {
      const res = await fetch('/api/watchlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: r.location.name,
          displayName: r.location.displayName,
          countryCode: r.location.countryCode,
          lat: r.location.lat,
          lon: r.location.lon,
          alertThresholdAqi,
          lastUsAqi: r.currentAqi.usAqi,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { item?: WatchlistEntry };
        if (data.item) {
          set((state) => ({
            watchlist: [
              data.item!,
              ...state.watchlist.filter((w) => w.id !== data.item!.id),
            ],
          }));
        }
      }
    } catch {}
  },

  removeFromWatchlist: async (id) => {
    try {
      await fetch(`/api/watchlist?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      set((state) => ({
        watchlist: state.watchlist.filter((w) => w.id !== id),
      }));
    } catch {}
  },

  loadTreePlantings: async (lat, lon) => {
    try {
      const url = new URL('/api/tree-tracker', window.location.origin);
      if (lat != null && lon != null) {
        url.searchParams.set('lat', String(lat));
        url.searchParams.set('lon', String(lon));
      }
      const res = await fetch(url.toString());
      if (res.ok) {
        const data = (await res.json()) as { items?: TreePlantingLog[] };
        set({ treePlantings: data.items ?? [] });
      }
    } catch {}
  },

  logTreePlanting: async (input) => {
    const loc = get().report?.location ?? get().selectedLocation;
    try {
      const res = await fetch('/api/tree-tracker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationName: loc.name,
          speciesName: input.speciesName,
          treeCount: input.treeCount,
          survivalPercent: 100,
          plantedBy: input.plantedBy,
          notes: input.notes,
          lat: loc.lat,
          lon: loc.lon,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { item?: TreePlantingLog };
        if (data.item) {
          set((state) => ({ treePlantings: [data.item!, ...state.treePlantings] }));
        }
      }
    } catch {}
  },

  updateTreeSurvival: async (id, survivalPercent) => {
    try {
      const res = await fetch('/api/tree-tracker', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, survivalPercent }),
      });
      if (res.ok) {
        const data = (await res.json()) as { item?: TreePlantingLog };
        if (data.item) {
          set((state) => ({
            treePlantings: state.treePlantings.map((t) =>
              t.id === id ? data.item! : t
            ),
          }));
        }
      }
    } catch {}
  },
}));
