import type { TreeSpeciesInfo } from '@/types/aether';
import { TtlLruCache } from '@/lib/cache/lruCache';
import { isSafeHttpUrl } from '@/lib/security/sanitize';
import { fetchJsonWithTimeout } from './http';

interface WikiSummaryResponse {
  thumbnail?: { source?: string };
  originalimage?: { source?: string };
}

const speciesPhotoCache = new TtlLruCache<string>({
  maxEntries: 400,
  defaultTtlMs: 24 * 60 * 60 * 1000,
});

/**
 * Fetches a real botanical photograph for a tree species via the open
 * Wikipedia REST Summary API (backed by Wikimedia Commons).
 */
export async function fetchSpeciesPhoto(scientificName: string): Promise<string | undefined> {
  const cleanTitle = scientificName
    .replace(/\([^)]*\)/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join('_');

  if (!cleanTitle) return undefined;

  const cached = speciesPhotoCache.get(cleanTitle.toLowerCase());
  if (cached !== null) return cached || undefined;

  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanTitle)}`;
    const data = await fetchJsonWithTimeout<WikiSummaryResponse>(url, {
      timeoutMs: 3500,
      retries: 0,
    });
    const imgUrl = data.thumbnail?.source ?? data.originalimage?.source;
    if (imgUrl && isSafeHttpUrl(imgUrl)) {
      speciesPhotoCache.set(cleanTitle.toLowerCase(), imgUrl);
      return imgUrl;
    }
  } catch {
    // Gracefully omit photo if unavailable
  }

  speciesPhotoCache.set(cleanTitle.toLowerCase(), '');
  return undefined;
}

export async function enrichSpeciesWithPhotos(
  species: TreeSpeciesInfo[]
): Promise<TreeSpeciesInfo[]> {
  const enriched = await Promise.all(
    species.map(async (sp) => {
      if (sp.imageUrl) return sp;
      const imageUrl = await fetchSpeciesPhoto(sp.scientificName);
      return imageUrl ? { ...sp, imageUrl } : sp;
    })
  );
  return enriched;
}

/**
 * Generates a real keyless overhead satellite imagery URL from ESRI World Imagery
 * for any polygon's exact geodesic bounding box [minLon, minLat, maxLon, maxLat].
 */
export function buildSatelliteSnapshotUrl(
  bbox: [number, number, number, number],
  width = 480,
  height = 280
): string {
  const [minLon, minLat, maxLon, maxLat] = bbox;
  const padLon = Math.max(0.004, (maxLon - minLon) * 0.28);
  const padLat = Math.max(0.004, (maxLat - minLat) * 0.28);
  const padded = [
    (minLon - padLon).toFixed(5),
    (minLat - padLat).toFixed(5),
    (maxLon + padLon).toFixed(5),
    (maxLat + padLat).toFixed(5),
  ].join(',');

  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=${padded}&bboxSR=4326&size=${width},${height}&format=jpg&f=image`;
}
