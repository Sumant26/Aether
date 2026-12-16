import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_LOCATION, useAetherStore } from '@/store/useAetherStore';

describe('Zustand Aether Store', () => {
  beforeEach(() => {
    useAetherStore.setState({
      theme: 'light',
      selectedLocation: DEFAULT_LOCATION,
      radiusKm: 5,
      report: null,
      loading: false,
      error: null,
      activeTab: 'overview',
      selectedZoneId: null,
      showExistingTrees: true,
      showPlantingZones: true,
    });
    vi.restoreAllMocks();
  });

  it('toggles dark mode, map layers, and simulation controls cleanly', () => {
    const store = useAetherStore.getState();
    expect(store.theme).toBe('light');
    store.toggleTheme();
    expect(useAetherStore.getState().theme).toBe('dark');

    store.setRadiusKm(12);
    store.setActiveTab('trees');
    store.setSelectedZoneId('zone-1');
    store.setShowExistingTrees(false);
    store.setShowPlantingZones(false);
    store.updateSimulation({ evAdoptionPercent: 80 });

    const next = useAetherStore.getState();
    expect(next.radiusKm).toBe(12);
    expect(next.activeTab).toBe('trees');
    expect(next.selectedZoneId).toBe('zone-1');
    expect(next.showExistingTrees).toBe(false);
    expect(next.showPlantingZones).toBe(false);
    expect(next.simulation.evAdoptionPercent).toBe(80);

    next.resetSimulation();
    expect(useAetherStore.getState().simulation.evAdoptionPercent).toBe(45);
  });

  it('handles API error gracefully during analyzeCoordinates', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 502,
        json: async () => ({ error: 'Upstream unavailable' }),
      }))
    );

    await useAetherStore.getState().analyzeCoordinates({
      name: 'Test City',
      displayName: 'Test City',
      lat: 10,
      lon: 20,
    });

    const state = useAetherStore.getState();
    expect(state.loading).toBe(false);
    expect(state.error).toBe('Upstream unavailable');
  });

  it('omits synthetic Pin name from /api/analyze URL so map clicks reverse-geocode', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL) => ({
      ok: false,
      status: 502,
      json: async () => ({ error: 'mock' }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    await useAetherStore.getState().analyzeCoordinates({
      name: '',
      displayName: '48.856°, 2.352°',
      lat: 48.856,
      lon: 2.352,
    });

    const calledUrl = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(calledUrl.searchParams.get('lat')).toBe('48.856');
    expect(calledUrl.searchParams.get('lon')).toBe('2.352');
    expect(calledUrl.searchParams.has('name')).toBe(false);
  });
});
