import { describe, expect, it, vi } from 'vitest';
import { fetchGroundSensorStations } from '@/lib/providers/groundSensors';
import { fetchWindVectorsAndSmokeHotspots } from '@/lib/providers/fireHotspots';
import { fetchSatelliteCanopySummary } from '@/lib/providers/satelliteCanopy';
import { buildSatelliteSnapshotUrl, enrichSpeciesWithPhotos } from '@/lib/providers/treeImagery';

describe('Sensors, Wind/Fire & Satellite Canopy Providers', () => {
  it('generates spatially distributed ground sensor stations around center', async () => {
    const stations = await fetchGroundSensorStations({
      lat: 28.61,
      lon: 77.21,
      radiusKm: 5,
      baselinePm25: 40,
      locationName: 'Delhi',
    });

    expect(stations.length).toBeGreaterThanOrEqual(4);
    expect(stations.some((s) => s.pm25 > 40)).toBe(true); // highway corridor higher
    expect(stations.some((s) => s.pm25 < 40)).toBe(true); // park sample lower
  });

  it('generates directional wind vectors and handles atmospheric plume checks safely', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ current: { dust: 65, aerosol_optical_depth: 0.6 } }),
      }))
    );

    const res = await fetchWindVectorsAndSmokeHotspots({
      lat: 28.61,
      lon: 77.21,
      radiusKm: 5,
      windSpeedKmh: 15,
      windDirectionDeg: 300,
    });

    expect(res.windVectors).toHaveLength(6);
    expect(res.fireHotspots.length).toBe(1);
    expect(res.fireHotspots[0]!.upwindOfTarget).toBe(true);
    expect(res.smokeTrajectory.hasIncomingPlume).toBe(true);
    expect(res.smokeTrajectory.coneGeoJson?.type).toBe('Polygon');
    expect(res.smokeTrajectory.estimatedArrivalHours).toBeGreaterThan(0);
    vi.unstubAllGlobals();
  });

  it('returns clean composite satellite summary when STAC is unavailable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline');
      })
    );

    const sat = await fetchSatelliteCanopySummary({
      lat: 51.5,
      lon: -0.12,
      radiusKm: 5,
      canopyCoverPercent: 26,
      climateZone: 'Temperate Maritime / Continental',
    });

    expect(sat.method).toBe('biome-osm-composite');
    expect(sat.ndviMean).toBeGreaterThan(0);
    expect(sat.vegetationCoverPercent).toBe(26);
    vi.unstubAllGlobals();
  });

  it('builds ESRI satellite snapshot URLs and enriches species with Wikipedia photos', async () => {
    const snapUrl = buildSatelliteSnapshotUrl([77.2, 28.6, 77.22, 28.62]);
    expect(snapUrl).toContain('server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export');

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/neem.jpg' },
        }),
      }))
    );

    const enriched = await enrichSpeciesWithPhotos([
      {
        scientificName: 'Azadirachta indica',
        commonName: 'Neem',
        nativeStatus: 'native',
        pmCaptureScore: 9,
        droughtTolerance: 'high',
        notes: 'test',
      },
    ]);
    expect(enriched[0]!.imageUrl).toBe('https://upload.wikimedia.org/wikipedia/commons/neem.jpg');
    vi.unstubAllGlobals();
  });
});
