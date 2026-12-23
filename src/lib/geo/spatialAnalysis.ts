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
  const allSpecies =
    recommendedSpeciesNames.length > 0 ? recommendedSpeciesNames : ['Hardy native windbreak'];

  interface ZoneTemplate {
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
  }

  const zoneTemplates: ZoneTemplate[] = [];

  // 1. Roadside tree & hedge corridors (from distinct OSM roads or directional axes)
  const uniqueRoads: Array<{ lat: number; lon: number; name?: string }> = [];
  for (const r of roadAnchors) {
    if (
      !uniqueRoads.some(
        (u) => Math.hypot(u.lat - r.lat, u.lon - r.lon) < 0.008 || (u.name && u.name === r.name)
      )
    ) {
      uniqueRoads.push(r);
    }
    if (uniqueRoads.length >= 3) break;
  }

  const roadFallbackBearings = [(windDirectionDeg + 90) % 360, (windDirectionDeg + 270) % 360];
  const roadSlots = Math.max(2, uniqueRoads.length);
  for (let i = 0; i < roadSlots; i++) {
    const anchor = uniqueRoads[i];
    const bearing = roadFallbackBearings[i % roadFallbackBearings.length]!;
    zoneTemplates.push({
      id: i === 0 ? 'zone-roadside-buffer' : `zone-roadside-buffer-${i + 1}`,
      label: anchor?.name
        ? `Roadside Tree & Hedge Corridor (${anchor.name})`
        : `Roadside Tree & Hedge Corridor ${i + 1}`,
      zoneType: 'roadside-buffer',
      bearing,
      distanceFraction: 0.24 + i * 0.14,
      subRadiusKm: Math.max(0.14, radiusKm * 0.12),
      priorityScore: 95 - i * 2,
      shareOfPlantable: 0.12,
      recommendedTrees: primaryTrees.length > 0 ? primaryTrees : ['Native street canopy'],
      rationale:
        'High-priority corridor to intercept tailpipe PM2.5 and NO₂ right next to major traffic arteries.',
      anchor,
    });
  }

  // 2. Upwind industrial & peri-urban greenbelt
  zoneTemplates.push({
    id: 'zone-upwind-shield',
    label: 'Upwind Industrial & Windbreak Greenbelt',
    zoneType: 'industrial-belt',
    bearing: windDirectionDeg,
    distanceFraction: 0.62,
    subRadiusKm: Math.max(0.22, radiusKm * 0.19),
    priorityScore: 92,
    shareOfPlantable: 0.18,
    recommendedTrees: allSpecies,
    rationale:
      'Positioned directly upwind to slow particulate advection and filter incoming dust/industrial plumes.',
  });

  // 3. School, hospital & clinic clean-air gardens/shields
  const civicTargets = vulnerableSites.slice(0, 3);
  if (civicTargets.length > 0) {
    civicTargets.forEach((site, idx) => {
      zoneTemplates.push({
        id: idx === 0 ? 'zone-school-hospital' : `zone-school-hospital-${idx + 1}`,
        label: `Clean-Air Tree & Garden Shield (${site.name})`,
        zoneType: 'school-hospital-shield',
        bearing: (windDirectionDeg + 180 + idx * 45) % 360,
        distanceFraction: 0.3 + idx * 0.1,
        subRadiusKm: Math.max(0.12, radiusKm * 0.11),
        priorityScore: 94 - idx * 2,
        shareOfPlantable: 0.08,
        recommendedTrees: secondaryTrees.length > 0 ? secondaryTrees : primaryTrees,
        rationale: `Equity-prioritized tree & garden buffer protecting ${site.name} (${site.kind}).`,
        anchor: site,
      });
    });
  } else {
    zoneTemplates.push({
      id: 'zone-school-hospital',
      label: 'School & Hospital Clean-Air Garden Shield',
      zoneType: 'school-hospital-shield',
      bearing: (windDirectionDeg + 200) % 360,
      distanceFraction: 0.32,
      subRadiusKm: Math.max(0.14, radiusKm * 0.13),
      priorityScore: 89,
      shareOfPlantable: 0.12,
      recommendedTrees: secondaryTrees.length > 0 ? secondaryTrees : primaryTrees,
      rationale: 'Low-allergen evergreen tree & garden buffers protecting children and clinics.',
      anchor: roadAnchors[1],
    });
  }

  // 4. Urban heat-island cooling pocket forest
  zoneTemplates.push({
    id: 'zone-heat-park',
    label: 'Urban Heat-Island Cooling Pocket Forest',
    zoneType: 'urban-heat-park',
    bearing: (windDirectionDeg + 310) % 360,
    distanceFraction: 0.42,
    subRadiusKm: Math.max(0.17, radiusKm * 0.15),
    priorityScore: 86,
    shareOfPlantable: 0.16,
    recommendedTrees: primaryTrees.length > 0 ? primaryTrees : ['Dense shade native canopy'],
    rationale:
      'Dense Miyawaki-style pocket forest cooling surface heat by 2–4 °C to slow ground-level ozone (O₃).',
  });

  // 5. Neighborhood community, pollinator & rain gardens
  zoneTemplates.push(
    {
      id: 'zone-community-garden-1',
      label: 'Community Food & Pollinator Garden (North-East Sector)',
      zoneType: 'community-garden',
      bearing: 55,
      distanceFraction: 0.36,
      subRadiusKm: Math.max(0.13, radiusKm * 0.11),
      priorityScore: 84,
      shareOfPlantable: 0.09,
      recommendedTrees: secondaryTrees.length > 0 ? secondaryTrees : allSpecies.slice(0, 2),
      rationale:
        'Neighborhood native orchard, raised food beds, and dust-trapping hedgerows converting vacant lots into cool green hubs.',
    },
    {
      id: 'zone-community-garden-2',
      label: 'Neighborhood Rain & Sensory Garden (South-West Sector)',
      zoneType: 'community-garden',
      bearing: 235,
      distanceFraction: 0.46,
      subRadiusKm: Math.max(0.13, radiusKm * 0.11),
      priorityScore: 82,
      shareOfPlantable: 0.09,
      recommendedTrees: primaryTrees.length > 0 ? primaryTrees : allSpecies.slice(0, 2),
      rationale:
        'Bioswale stormwater garden paired with broad-leaf native trees to bind surface dust and cool surrounding blocks.',
    },
    {
      id: 'zone-peri-urban-belt',
      label: 'Peri-Urban Agroforestry & Orchard Belt',
      zoneType: 'peri-urban-greenbelt',
      bearing: (windDirectionDeg + 145) % 360,
      distanceFraction: 0.74,
      subRadiusKm: Math.max(0.2, radiusKm * 0.17),
      priorityScore: 80,
      shareOfPlantable: 0.14,
      recommendedTrees: allSpecies,
      rationale:
        'Outer ecological ring combining fruit/nut agroforestry, native windbreaks, and continuous greenway trails.',
    }
  );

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
    const estimatedTrees = zoneHectares * 450;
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
