import type { ClimateZone, PlantingZoneFeature } from '@/types/aether';

export interface PlantingPrescription {
  methodTitle: string;
  spacing: string;
  careNote: string;
  centerLat: number | null;
  centerLon: number | null;
}

/**
 * Returns site-specific planting geometry, spacing, and 3-year maintenance steps
 * for a priority planting zone plus its approximate center coordinates.
 */
export function getZonePlantingPrescription(
  zone: PlantingZoneFeature,
  climateZone: ClimateZone,
  windCardinal: string
): PlantingPrescription {
  let centerLon: number | null = null;
  let centerLat: number | null = null;

  if (zone.bbox && zone.bbox.length === 4) {
    centerLon = (zone.bbox[0] + zone.bbox[2]) / 2;
    centerLat = (zone.bbox[1] + zone.bbox[3]) / 2;
  } else if (zone.geometry?.coordinates?.[0]?.length) {
    const ring = zone.geometry.coordinates[0];
    centerLon = ring.reduce((sum, pt) => sum + (pt[0] ?? 0), 0) / ring.length;
    centerLat = ring.reduce((sum, pt) => sum + (pt[1] ?? 0), 0) / ring.length;
  }

  const aridCare =
    climateZone === 'Arid / Semi-Arid'
      ? 'Sub-surface terracotta/drip irrigation + 10 cm organic mulch for 36 months.'
      : 'Deep root watering during dry spells + compost mulching for first 24–36 months.';

  switch (zone.zoneType) {
    case 'roadside-buffer':
      return {
        methodTitle: '2-Tier Curb Hedge + Staggered Canopy',
        spacing: '1.5 m shrub hedge at curb; 4.5 m tree row behind',
        careNote: `Keeps exhaust plumes trapped without forming a closed street-canyon ceiling. ${aridCare}`,
        centerLat,
        centerLon,
      };
    case 'industrial-belt':
      return {
        methodTitle: `Upwind Windbreak Belt (${windCardinal} exposure)`,
        spacing: '3 m × 3 m staggered triangular shelterbelt',
        careNote: `Multi-row evergreen barrier slows incoming particulates from upwind corridors. ${aridCare}`,
        centerLat,
        centerLon,
      };
    case 'school-hospital-shield':
      return {
        methodTitle: 'Low-Allergen Perimeter Clean-Air Tree & Garden Shield',
        spacing: '3.5 m perimeter double row around playgrounds & entrances',
        careNote: `Uses non-allergenic, low-VOC native evergreens protecting children & patients. ${aridCare}`,
        centerLat,
        centerLon,
      };
    case 'community-garden':
      return {
        methodTitle: 'Raised Pollinator Garden + Shade Tree Canopy',
        spacing: '1.2 m raised garden beds inside a 5 m native orchard & hedge ring',
        careNote: `Combines native shrubs, medicinal/edible beds, and dust-capturing shade trees. ${aridCare}`,
        centerLat,
        centerLon,
      };
    case 'peri-urban-greenbelt':
      return {
        methodTitle: 'Agroforestry Windbreak & Multi-Row Orchard Belt',
        spacing: '4 m × 5 m staggered timber, fruit & pollinator hedgerow strips',
        careNote: `Stabilizes peri-urban soil against wind erosion while filtering incoming air. ${aridCare}`,
        centerLat,
        centerLon,
      };
    case 'urban-heat-park':
    default:
      return {
        methodTitle: 'Miyawaki Multi-Strata Pocket Forest',
        spacing: '3–4 native saplings/m² (canopy, sub-tree & shrub layers)',
        careNote: `Rapidly builds dense shade to cool urban heat islands and slow ground-level O₃. ${aridCare}`,
        centerLat,
        centerLon,
      };
  }
}
