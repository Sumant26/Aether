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
    neighbourhood?: string;
    suburb?: string;
    city_district?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    county?: string;
    state_district?: string;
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

      const addr = data.address;
      const locality =
        addr?.city ||
        addr?.town ||
        addr?.village ||
        addr?.municipality ||
        addr?.suburb ||
        addr?.city_district ||
        addr?.neighbourhood ||
        addr?.county ||
        addr?.state_district ||
        data.name;

      const city = locality || `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
      const formattedDisplay = [locality, addr?.state, addr?.country]
        .filter((part, idx, arr) => Boolean(part) && arr.indexOf(part) === idx)
        .join(', ');

      return [
        {
          name: city,
          displayName: formattedDisplay || data.display_name || city,
          lat,
          lon,
          country: addr?.country,
          countryCode: addr?.country_code?.toUpperCase(),
          admin1: addr?.state,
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
