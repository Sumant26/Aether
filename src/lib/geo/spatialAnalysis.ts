import * as turf from '@turf/turf';
import type { ExistingTreeZoneFeature, PlantingZoneFeature, VulnerableSite } from '@/types/aether';
import type { GreenAnchor } from '@/lib/providers/biodiversity';
import { buildSatelliteSnapshotUrl } from '@/lib/providers/treeImagery';

export function buildAnalysisBoundary(
  lat: number,
  lon: number,
  radiusKm: number
): {
  boundaryGeoJson: GeoJSON.Feature<GeoJSON.Polygon>;
  areaKm2: number;
} {
  const center = turf.point([lon, lat]);
  const circle = turf.circle(center, radiusKm, { steps: 64, units: 'kilometers' });
  const areaKm2 = Math.round((turf.area(circle) / 1_000_000) * 100) / 100;

  return {
    boundaryGeoJson: circle,
    areaKm2,
  };
}

/**
 * Wraps a user-drawn GeoJSON polygon and computes its exact geodesic centroid,
 * area in km², and equivalent radius in km using Turf.js.
 */
export function buildCustomPolygonBoundary(polygon: GeoJSON.Polygon): {
  boundaryGeoJson: GeoJSON.Feature<GeoJSON.Polygon>;
  areaKm2: number;
  centroidLat: number;
  centroidLon: number;
  equivalentRadiusKm: number;
} {
  const feature = turf.polygon(polygon.coordinates);
  const areaKm2 = Math.max(0.05, Math.round((turf.area(feature) / 1_000_000) * 100) / 100);
  const centroid = turf.centroid(feature);
  const [centroidLon, centroidLat] = centroid.geometry.coordinates;
  const equivalentRadiusKm = Math.max(
    0.4,
    Math.min(25, Math.round(Math.sqrt(areaKm2 / Math.PI) * 10) / 10)
  );

  return {
    boundaryGeoJson: feature,
    areaKm2,
    centroidLat: centroidLat!,
    centroidLon: centroidLon!,
    equivalentRadiusKm,
  };
}

export function generateExistingTreeZones(params: {
  lat: number;
  lon: number;
  radiusKm: number;
  greenAnchors: GreenAnchor[];
  estimatedTreeCount: number;
  analysisAreaKm2: number;
  canopyCoverPercent: number;
}): ExistingTreeZoneFeature[] {
  const {
    lat,
    lon,
    radiusKm,
    greenAnchors,
    estimatedTreeCount,
    analysisAreaKm2,
    canopyCoverPercent,
  } = params;

  const center = turf.point([lon, lat]);
  const totalCanopyHectares = Math.max(
    10,
    Math.round(analysisAreaKm2 * 100 * (canopyCoverPercent / 100))
  );

  if (greenAnchors.length > 0) {
    const shareTrees = Math.max(120, Math.round((estimatedTreeCount * 0.35) / greenAnchors.length));
    const shareHa = Math.max(3, Math.round((totalCanopyHectares * 0.35) / greenAnchors.length));

    return greenAnchors.slice(0, 6).map((anchor, idx) => {
      const subRadius =
        anchor.kind === 'forest' || anchor.kind === 'wood'
          ? Math.max(0.18, radiusKm * 0.11)
          : Math.max(0.12, radiusKm * 0.08);
      const poly = turf.circle(turf.point([anchor.lon, anchor.lat]), subRadius, {
        steps: 20,
        units: 'kilometers',
      });
      const rawBox = turf.bbox(poly);
      const bbox: [number, number, number, number] = [rawBox[0], rawBox[1], rawBox[2], rawBox[3]];
      return {
        id: `existing-tree-zone-${idx}`,
        label: anchor.name
          ? `${anchor.name} (${anchor.kind})`
          : `Existing Green Canopy (${anchor.kind})`,
        source: 'osm-park-forest',
        areaHectares: shareHa,
        estimatedTrees: shareTrees,
        bbox,
        satelliteSnapshotUrl: buildSatelliteSnapshotUrl(bbox),
        geometry: poly.geometry,
      };
    });
  }

  const bearings = [35, 135, 255];
  return bearings.map((bearing, idx) => {
    const pt = turf.destination(center, radiusKm * (0.35 + idx * 0.12), bearing, {
      units: 'kilometers',
    });
    const poly = turf.circle(pt, Math.max(0.15, radiusKm * 0.11), {
      steps: 20,
      units: 'kilometers',
    });
    const rawBox = turf.bbox(poly);
    const bbox: [number, number, number, number] = [rawBox[0], rawBox[1], rawBox[2], rawBox[3]];
    return {
      id: `existing-canopy-est-${idx}`,
      label: `Existing Urban / Peri-Urban Canopy Sector ${idx + 1}`,
      source: 'canopy-estimate',
      areaHectares: Math.max(8, Math.round(totalCanopyHectares / 4)),
      estimatedTrees: Math.max(500, Math.round(estimatedTreeCount / 4)),
      bbox,
      satelliteSnapshotUrl: buildSatelliteSnapshotUrl(bbox),
      geometry: poly.geometry,
    };
  });
}

export function generatePriorityPlantingZones(params: {
  lat: number;
  lon: number;
  radiusKm: number;
  windDirectionDeg: number;
  roadAnchors: Array<{ lat: number; lon: number; name?: string }>;
  vulnerableSites?: VulnerableSite[];
  availablePlantableHectares: number;
  recommendedSpeciesNames: string[];
}): PlantingZoneFeature[] {
  const {
    lat,
    lon,
    radiusKm,
    windDirectionDeg,
    roadAnchors,
    vulnerableSites = [],
    availablePlantableHectares,
    recommendedSpeciesNames,
  } = params;
  const center = turf.point([lon, lat]);

  const primaryTrees = recommendedSpeciesNames.slice(0, 2);
  const secondaryTrees = recommendedSpeciesNames.slice(1, 3);
  const firstVulnerable = vulnerableSites[0];

  const zoneTemplates: Array<{
    id: string;
    label: string;
    zoneType: PlantingZoneFeature['zoneType'];
    bearing: number;
    distanceFraction: number;
    subRadiusKm: number;
    priorityScore: number;
    shareOfPlantable: number;
    recommendedTrees: string[];
    rationale: string;
    anchor?: { lat: number; lon: number };
  }> = [
    {
      id: 'zone-roadside-buffer',
      label: 'Add Roadside Hedge & Canopy Buffer',
      zoneType: 'roadside-buffer',
      bearing: (windDirectionDeg + 90) % 360,
      distanceFraction: 0.25,
      subRadiusKm: Math.max(0.15, radiusKm * 0.14),
      priorityScore: 95,
      shareOfPlantable: 0.24,
      recommendedTrees: primaryTrees.length > 0 ? primaryTrees : ['Native street canopy'],
      rationale:
        'High-priority corridor to intercept tailpipe PM2.5 and NO₂ right next to major traffic arteries.',
      anchor: roadAnchors[0],
    },
    {
      id: 'zone-upwind-shield',
      label: 'Add Upwind Industrial / Peri-Urban Greenbelt',
      zoneType: 'industrial-belt',
      bearing: windDirectionDeg,
      distanceFraction: 0.62,
      subRadiusKm: Math.max(0.22, radiusKm * 0.2),
      priorityScore: 91,
      shareOfPlantable: 0.34,
      recommendedTrees:
        recommendedSpeciesNames.length > 0 ? recommendedSpeciesNames : ['Hardy native windbreak'],
      rationale:
        'Positioned directly upwind to slow particulate advection and filter incoming dust/industrial plumes.',
    },
    {
      id: 'zone-school-hospital',
      label: firstVulnerable
        ? `Add Clean-Air Shield (${firstVulnerable.name})`
        : 'Add School & Hospital Clean-Air Shield',
      zoneType: 'school-hospital-shield',
      bearing: (windDirectionDeg + 200) % 360,
      distanceFraction: 0.32,
      subRadiusKm: Math.max(0.14, radiusKm * 0.13),
      priorityScore: firstVulnerable ? 94 : 88,
      shareOfPlantable: 0.15,
      recommendedTrees: secondaryTrees.length > 0 ? secondaryTrees : primaryTrees,
      rationale: firstVulnerable
        ? `Equity-prioritized vegetative shield protecting ${firstVulnerable.name} (${firstVulnerable.kind}).`
        : 'Low-allergen evergreen buffers protecting children and medically vulnerable residents.',
      anchor: firstVulnerable ?? roadAnchors[1],
    },
    {
      id: 'zone-heat-park',
      label: 'Add Urban Heat-Island Cooling Pocket Forest',
      zoneType: 'urban-heat-park',
      bearing: (windDirectionDeg + 310) % 360,
      distanceFraction: 0.45,
      subRadiusKm: Math.max(0.18, radiusKm * 0.16),
      priorityScore: 84,
      shareOfPlantable: 0.27,
      recommendedTrees: primaryTrees.length > 0 ? primaryTrees : ['Dense shade native canopy'],
      rationale:
        'Dense Miyawaki-style pocket forest cooling surface heat by 2–4 °C to slow ground-level ozone (O₃).',
    },
  ];

  return zoneTemplates.map((tpl) => {
    const zoneCenter = tpl.anchor
      ? turf.point([tpl.anchor.lon, tpl.anchor.lat])
      : turf.destination(center, radiusKm * tpl.distanceFraction, tpl.bearing, {
          units: 'kilometers',
        });

    const polygon = turf.circle(zoneCenter, tpl.subRadiusKm, {
      steps: 24,
      units: 'kilometers',
    });

    const zoneHectares = Math.max(
      2,
      Math.round(availablePlantableHectares * tpl.shareOfPlantable)
    );
    const estimatedTrees = zoneHectares * 280;
    const rawBox = turf.bbox(polygon);
    const bbox: [number, number, number, number] = [rawBox[0], rawBox[1], rawBox[2], rawBox[3]];

    return {
      id: tpl.id,
      label: tpl.label,
      zoneType: tpl.zoneType,
      priorityScore: tpl.priorityScore,
      areaHectares: zoneHectares,
      estimatedTrees,
      recommendedTrees: tpl.recommendedTrees,
      rationale: tpl.rationale,
      bbox,
      satelliteSnapshotUrl: buildSatelliteSnapshotUrl(bbox),
      geometry: polygon.geometry,
    };
  });
}
