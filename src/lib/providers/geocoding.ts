import type { GeoLocation } from '@/types/aether';
import { TtlLruCache } from '@/lib/cache/lruCache';
import { fetchJsonWithTimeout } from './http';

interface OpenMeteoGeoResult {
  results?: Array<{
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    country_code?: string;
    admin1?: string;
    elevation?: number;
    population?: number;
    timezone?: string;
  }>;
}

interface NominatimReverseResult {
  name?: string;
  display_name?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
    country_code?: string;
  };
}

const geocodeCache = new TtlLruCache<GeoLocation[]>({
  maxEntries: 500,
  defaultTtlMs: 60 * 60 * 1000,
});

export async function searchLocations(query: string): Promise<GeoLocation[]> {
  const key = query.toLowerCase().trim();
  const { value } = await geocodeCache.getOrCompute(key, async () => {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.searchParams.set('name', query);
    url.searchParams.set('count', '8');
    url.searchParams.set('language', 'en');
    url.searchParams.set('format', 'json');

    const data = await fetchJsonWithTimeout<OpenMeteoGeoResult>(url.toString());
    return (data.results ?? []).map((item) => ({
      name: item.name,
      displayName: [item.name, item.admin1, item.country].filter(Boolean).join(', '),
      lat: item.latitude,
      lon: item.longitude,
      country: item.country,
      countryCode: item.country_code?.toUpperCase(),
      admin1: item.admin1,
      elevationMeters: item.elevation,
      population: item.population,
      timezone: item.timezone,
    }));
  });

  return value;
}

export async function reverseGeocode(lat: number, lon: number): Promise<GeoLocation> {
  const key = `rev:${lat.toFixed(3)}:${lon.toFixed(3)}`;
  const { value } = await geocodeCache.getOrCompute(key, async () => {
    try {
      const url = new URL('https://nominatim.openstreetmap.org/reverse');
      url.searchParams.set('lat', lat.toFixed(5));
      url.searchParams.set('lon', lon.toFixed(5));
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('accept-language', 'en');

      const data = await fetchJsonWithTimeout<NominatimReverseResult>(url.toString(), {
        timeoutMs: 4500,
        retries: 0,
      });

      const city =
        data.address?.city ||
        data.address?.town ||
        data.address?.village ||
        data.name ||
        `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;

      return [
        {
          name: city,
          displayName: data.display_name || city,
          lat,
          lon,
          country: data.address?.country,
          countryCode: data.address?.country_code?.toUpperCase(),
          admin1: data.address?.state,
        },
      ];
    } catch {
      return [
        {
          name: `Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
          displayName: `Coordinates ${lat.toFixed(3)}°, ${lon.toFixed(3)}°`,
          lat,
          lon,
        },
      ];
    }
  });

  return value[0]!;
}
