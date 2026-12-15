import type {
  ClimateZone,
  LocalTreePhoto,
  TreeSpeciesInfo,
  VulnerableSite,
} from '@/types/aether';
import { isSafeHttpUrl } from '@/lib/security/sanitize';
import { fetchJsonWithTimeout } from './http';

interface GbifResponse {
  results?: Array<{
    key?: number;
    species?: string;
    scientificName?: string;
    vernacularName?: string;
    family?: string;
    decimalLatitude?: number;
    decimalLongitude?: number;
    locality?: string;
    media?: Array<{
      type?: string;
      identifier?: string;
      creator?: string;
    }>;
  }>;
}

interface OverpassResponse {
  elements?: Array<{
    type: string;
    id: number;
    lat?: number;
    lon?: number;
    center?: { lat: number; lon: number };
    tags?: Record<string, string>;
  }>;
}

export interface GreenAnchor {
  lat: number;
  lon: number;
  name?: string;
  kind: 'park' | 'forest' | 'wood' | 'tree';
}

export interface SpatialEcologyObservation {
  canopyCoverPercent: number;
  roadDensityScore: number;
  roadAnchors: Array<{ lat: number; lon: number; name?: string }>;
  greenAnchors: GreenAnchor[];
  vulnerableSites: VulnerableSite[];
  observedSpecies: TreeSpeciesInfo[];
  localTreePhotos: LocalTreePhoto[];
  biodiversitySource: string;
  spatialSource: string;
}

const DEFAULT_CANOPY_BY_CLIMATE: Record<ClimateZone, number> = {
  'Tropical Wet': 36,
  'Tropical Savanna': 22,
  'Humid Subtropical': 26,
  Mediterranean: 18,
  'Temperate Maritime / Continental': 28,
  'Arid / Semi-Arid': 7,
  'Boreal / Subarctic': 42,
  'Alpine / Highland': 24,
};

export async function fetchLocalEcologyObservations(params: {
  lat: number;
  lon: number;
  radiusKm: number;
  climateZone: ClimateZone;
}): Promise<SpatialEcologyObservation> {
  const { lat, lon, radiusKm, climateZone } = params;
  const delta = Math.min(0.35, Math.max(0.05, radiusKm / 111));

  // Query GBIF plants with geotagged StillImage media near this location
  const gbifImgUrl = new URL('https://api.gbif.org/v1/occurrence/search');
  gbifImgUrl.searchParams.set('taxonKey', '7707728');
  gbifImgUrl.searchParams.set('mediaType', 'StillImage');
  gbifImgUrl.searchParams.set('decimalLatitude', `${(lat - delta).toFixed(3)},${(lat + delta).toFixed(3)}`);
  gbifImgUrl.searchParams.set('decimalLongitude', `${(lon - delta).toFixed(3)},${(lon + delta).toFixed(3)}`);
  gbifImgUrl.searchParams.set('hasCoordinate', 'true');
  gbifImgUrl.searchParams.set('limit', '20');

  const smallDelta = Math.min(0.06, radiusKm / 111);
  const bbox = `${(lat - smallDelta).toFixed(4)},${(lon - smallDelta).toFixed(4)},${(lat + smallDelta).toFixed(4)},${(lon + smallDelta).toFixed(4)}`;
  const overpassQuery = `[out:json][timeout:4];(way["leisure"="park"](${bbox});way["landuse"="forest"](${bbox});way["natural"="wood"](${bbox});node["natural"="tree"](${bbox});way["highway"~"^(motorway|trunk|primary)$"](${bbox});nwr["amenity"~"^(school|hospital|clinic|kindergarten)$"](${bbox}););out center 80;`;
  const overpassUrl = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`;

  const [gbifRes, overpassRes] = await Promise.allSettled([
    fetchJsonWithTimeout<GbifResponse>(gbifImgUrl.toString(), { timeoutMs: 5500, retries: 0 }),
    fetchJsonWithTimeout<OverpassResponse>(overpassUrl, { timeoutMs: 5000, retries: 0 }),
  ]);

  const seenSpecies = new Set<string>();
  const observedSpecies: TreeSpeciesInfo[] = [];
  const localTreePhotos: LocalTreePhoto[] = [];

  if (gbifRes.status === 'fulfilled') {
    for (const rec of gbifRes.value.results ?? []) {
      const sci = rec.species || rec.scientificName;
      if (!sci) continue;

      const mediaImg = rec.media?.find(
        (m) => m.identifier && isSafeHttpUrl(m.identifier) && m.identifier.startsWith('https://')
      );

      if (mediaImg?.identifier && localTreePhotos.length < 6) {
        localTreePhotos.push({
          id: `gbif-photo-${rec.key ?? localTreePhotos.length}`,
          scientificName: sci,
          commonName: rec.vernacularName || rec.family || 'Local Observed Flora',
          imageUrl: mediaImg.identifier,
          lat: rec.decimalLatitude,
          lon: rec.decimalLongitude,
          caption: rec.locality
            ? `Photographed near ${rec.locality}`
            : `Geotagged flora near ${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
          sourceLabel: 'GBIF Field Observation',
        });
      }

      if (!seenSpecies.has(sci.toLowerCase()) && observedSpecies.length < 6) {
        seenSpecies.add(sci.toLowerCase());
        observedSpecies.push({
          scientificName: sci,
          commonName: rec.vernacularName || rec.family || 'Local Recorded Flora',
          nativeStatus: 'native',
          pmCaptureScore: 7,
          droughtTolerance: climateZone === 'Arid / Semi-Arid' ? 'high' : 'moderate',
          notes: 'Recorded nearby in GBIF biodiversity occurrence observations.',
          imageUrl: mediaImg?.identifier,
        });
      }
    }
  }

  let greenCount = 0;
  let roadCount = 0;
  const roadAnchors: Array<{ lat: number; lon: number; name?: string }> = [];
  const greenAnchors: GreenAnchor[] = [];
  const vulnerableSites: VulnerableSite[] = [];

  if (overpassRes.status === 'fulfilled') {
    for (const el of overpassRes.value.elements ?? []) {
      const tags = el.tags ?? {};
      const pt = el.center ?? (el.lat && el.lon ? { lat: el.lat, lon: el.lon } : undefined);

      if (
        tags.leisure === 'park' ||
        tags.landuse === 'forest' ||
        tags.natural === 'wood' ||
        tags.natural === 'tree'
      ) {
        greenCount++;
        if (pt && greenAnchors.length < 8) {
          const kind: GreenAnchor['kind'] =
            tags.landuse === 'forest'
              ? 'forest'
              : tags.natural === 'wood'
                ? 'wood'
                : tags.natural === 'tree'
                  ? 'tree'
                  : 'park';
          greenAnchors.push({ lat: pt.lat, lon: pt.lon, name: tags.name, kind });
        }
      }

      if (tags.highway) {
        roadCount++;
        if (pt && roadAnchors.length < 3) {
          roadAnchors.push({ lat: pt.lat, lon: pt.lon, name: tags.name });
        }
      }

      const amenity = tags.amenity;
      if (
        pt &&
        (amenity === 'school' ||
          amenity === 'hospital' ||
          amenity === 'clinic' ||
          amenity === 'kindergarten') &&
        vulnerableSites.length < 10
      ) {
        vulnerableSites.push({
          id: `site-${el.id}`,
          name: tags.name || `Local ${amenity}`,
          kind: amenity,
          lat: pt.lat,
          lon: pt.lon,
          priorityNote: `High-priority clean-air buffer target (${amenity})`,
        });
      }
    }
  }

  const baseCanopy = DEFAULT_CANOPY_BY_CLIMATE[climateZone];
  const osmAdjustment =
    overpassRes.status === 'fulfilled'
      ? Math.min(18, greenCount * 0.7) - Math.min(8, roadCount * 0.35)
      : 0;
  const canopyCoverPercent = Math.max(
    3,
    Math.min(72, Math.round((baseCanopy + osmAdjustment) * 10) / 10)
  );
  const roadDensityScore =
    overpassRes.status === 'fulfilled'
      ? Math.min(1, Math.max(0.15, roadCount / 22))
      : 0.5;

  return {
    canopyCoverPercent,
    roadDensityScore,
    roadAnchors,
    greenAnchors,
    vulnerableSites,
    observedSpecies,
    localTreePhotos,
    biodiversitySource:
      gbifRes.status === 'fulfilled' && observedSpecies.length > 0
        ? 'GBIF Global Biodiversity Occurrence API + Wikimedia Commons'
        : 'Köppen-Geiger Biome Ecology Library + Wikimedia Commons',
    spatialSource:
      overpassRes.status === 'fulfilled'
        ? 'OpenStreetMap (Overpass Parks/Roads/Schools) + ESRI World Imagery'
        : 'Biome Canopy Baseline + ESRI World Imagery',
  };
}
