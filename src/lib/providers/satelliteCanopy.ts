import { fromUrl } from 'geotiff';
import type { ClimateZone, SatelliteCanopySummary } from '@/types/aether';
import { fetchJsonWithTimeout } from './http';

interface StacSearchResponse {
  features?: Array<{
    id: string;
    properties?: {
      datetime?: string;
      'eo:cloud_cover'?: number;
    };
    assets?: {
      B04?: { href?: string };
      B08?: { href?: string };
    };
  }>;
}

/**
 * Queries Microsoft Planetary Computer STAC for recent Sentinel-2 L2A scenes
 * and attempts a tiny Cloud-Optimized GeoTIFF (COG) window read via `geotiff`
 * to compute live NDVI vegetation signals. Gracefully falls back to STAC scene
 * metadata or biome-OSM composite if COG range reads are unavailable.
 */
export async function fetchSatelliteCanopySummary(params: {
  lat: number;
  lon: number;
  radiusKm: number;
  canopyCoverPercent: number;
  climateZone: ClimateZone;
}): Promise<SatelliteCanopySummary> {
  const { lat, lon, radiusKm, canopyCoverPercent, climateZone } = params;
  const delta = Math.min(0.15, Math.max(0.02, radiusKm / 111));
  const bbox = [
    Number((lon - delta).toFixed(4)),
    Number((lat - delta).toFixed(4)),
    Number((lon + delta).toFixed(4)),
    Number((lat + delta).toFixed(4)),
  ];

  const fallbackNdvi =
    Math.round(Math.min(0.78, Math.max(0.08, canopyCoverPercent / 100 + 0.12)) * 100) / 100;
  const builtUpFallback =
    climateZone === 'Arid / Semi-Arid'
      ? Math.max(10, Math.round(65 - canopyCoverPercent))
      : Math.max(15, Math.round(72 - canopyCoverPercent));
  const bareFallback = Math.max(5, 100 - Math.round(canopyCoverPercent) - builtUpFallback);

  try {
    const stacUrl = new URL('https://planetarycomputer.microsoft.com/api/stac/v1/search');
    stacUrl.searchParams.set('collections', 'sentinel-2-l2a');
    stacUrl.searchParams.set('bbox', bbox.join(','));
    stacUrl.searchParams.set('limit', '3');

    const stac = await fetchJsonWithTimeout<StacSearchResponse>(stacUrl.toString(), {
      timeoutMs: 4500,
      retries: 0,
    });

    const best = (stac.features ?? []).sort(
      (a, b) => (a.properties?.['eo:cloud_cover'] ?? 100) - (b.properties?.['eo:cloud_cover'] ?? 100)
    )[0];

    if (best) {
      const sceneDate = best.properties?.datetime?.slice(0, 10) ?? new Date().toISOString().slice(0, 10);
      const cloudCoverPercent = Math.round(best.properties?.['eo:cloud_cover'] ?? 15);

      // Attempt lightweight 4x4 COG sample read when public unsigned href is accessible
      const redHref = best.assets?.B04?.href;
      const nirHref = best.assets?.B08?.href;
      if (redHref && nirHref) {
        try {
          const [redTiff, nirTiff] = await Promise.all([fromUrl(redHref), fromUrl(nirHref)]);
          const [redImg, nirImg] = await Promise.all([redTiff.getImage(), nirTiff.getImage()]);
          const [redData, nirData] = await Promise.all([
            redImg.readRasters({ window: [0, 0, 8, 8], interleave: true }),
            nirImg.readRasters({ window: [0, 0, 8, 8], interleave: true }),
          ]);
          let ndviSum = 0;
          let count = 0;
          for (let i = 0; i < Math.min(redData.length, nirData.length); i++) {
            const r = Number(redData[i] ?? 0);
            const n = Number(nirData[i] ?? 0);
            if (r + n > 0) {
              ndviSum += (n - r) / (n + r);
              count++;
            }
          }
          if (count > 0) {
            const ndviMean = Math.round((ndviSum / count) * 100) / 100;
            const vegPct = Math.max(4, Math.min(85, Math.round(((ndviMean + 0.1) / 0.85) * 100)));
            return {
              provider: `Sentinel-2 L2A (${best.id.slice(0, 22)})`,
              sceneDate,
              cloudCoverPercent,
              ndviMean,
              vegetationCoverPercent: vegPct,
              builtUpPercent: Math.max(8, 85 - vegPct),
              bareLandPercent: Math.max(5, 100 - vegPct - Math.max(8, 85 - vegPct)),
              method: 'sentinel-stac-cog',
            };
          }
        } catch {
          // Planetary Computer asset signing may require token; return STAC scene metadata cleanly
        }
      }

      return {
        provider: `Sentinel-2 L2A STAC (${best.id.slice(0, 22)})`,
        sceneDate,
        cloudCoverPercent,
        ndviMean: fallbackNdvi,
        vegetationCoverPercent: Math.round(canopyCoverPercent),
        builtUpPercent: builtUpFallback,
        bareLandPercent: bareFallback,
        method: 'stac-scene-metadata',
      };
    }
  } catch {
    // Graceful fallback when offline/rate-limited
  }

  return {
    provider: 'Biome + OSM Canopy Composite',
    sceneDate: new Date().toISOString().slice(0, 10),
    cloudCoverPercent: 0,
    ndviMean: fallbackNdvi,
    vegetationCoverPercent: Math.round(canopyCoverPercent),
    builtUpPercent: builtUpFallback,
    bareLandPercent: bareFallback,
    method: 'biome-osm-composite',
  };
}
