import { describe, expect, it } from 'vitest';
import * as turf from '@turf/turf';
import {
  buildAnalysisBoundary,
  buildCustomPolygonBoundary,
  generateExistingTreeZones,
  generatePriorityPlantingZones,
} from '@/lib/geo/spatialAnalysis';

describe('Turf.js geospatial boundary, existing canopy & planting zones', () => {
  it('builds a geodesic circle with accurate area in km2', () => {
    const { boundaryGeoJson, areaKm2 } = buildAnalysisBoundary(28.6139, 77.209, 5);
    const expected = Math.PI * 5 * 5;
    expect(areaKm2).toBeGreaterThan(expected * 0.96);
    expect(areaKm2).toBeLessThan(expected * 1.04);
    expect(boundaryGeoJson.geometry.type).toBe('Polygon');
  });

  it('generates existing tree zones from OSM anchors and fallback canopy sectors', () => {
    const fromOsm = generateExistingTreeZones({
      lat: 51.5074,
      lon: -0.1278,
      radiusKm: 5,
      greenAnchors: [{ lat: 51.508, lon: -0.16, name: 'Hyde Park', kind: 'park' }],
      estimatedTreeCount: 50_000,
      analysisAreaKm2: 78.5,
      canopyCoverPercent: 25,
    });
    expect(fromOsm).toHaveLength(1);
    expect(fromOsm[0]!.label).toContain('Hyde Park');
    expect(fromOsm[0]!.satelliteSnapshotUrl).toContain('World_Imagery');
    expect(turf.area(fromOsm[0]!.geometry)).toBeGreaterThan(0);

    const fallback = generateExistingTreeZones({
      lat: 25,
      lon: 55,
      radiusKm: 5,
      greenAnchors: [],
      estimatedTreeCount: 12_000,
      analysisAreaKm2: 78.5,
      canopyCoverPercent: 7,
    });
    expect(fallback).toHaveLength(3);
  });

  it('generates valid priority planting zone polygons with recommended species', () => {
    const zones = generatePriorityPlantingZones({
      lat: 51.5074,
      lon: -0.1278,
      radiusKm: 5,
      windDirectionDeg: 240,
      roadAnchors: [{ lat: 51.51, lon: -0.12, name: 'A40' }],
      availablePlantableHectares: 500,
      recommendedSpeciesNames: ['Small-Leaved Linden (Tilia cordata)', 'Field Maple (Acer campestre)'],
    });

    expect(zones.length).toBeGreaterThanOrEqual(8);
    expect(zones.some((z) => z.zoneType === 'community-garden')).toBe(true);
    for (const z of zones) {
      expect(z.areaHectares).toBeGreaterThan(0);
      expect(z.estimatedTrees).toBe(z.areaHectares * 450);
      expect(z.recommendedTrees.length).toBeGreaterThan(0);
      expect(turf.area(z.geometry)).toBeGreaterThan(0);
    }
  });

  it('computes area, centroid, and equivalent radius for a custom drawn polygon', () => {
    const custom = buildCustomPolygonBoundary({
      type: 'Polygon',
      coordinates: [
        [
          [77.2, 28.6],
          [77.23, 28.6],
          [77.23, 28.63],
          [77.2, 28.63],
          [77.2, 28.6],
        ],
      ],
    });

    expect(custom.areaKm2).toBeGreaterThan(5);
    expect(custom.centroidLat).toBeCloseTo(28.615, 2);
    expect(custom.centroidLon).toBeCloseTo(77.215, 2);
    expect(custom.equivalentRadiusKm).toBeGreaterThan(1);
  });
});
