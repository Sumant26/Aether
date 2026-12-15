'use client';

import { useEffect, useRef, useState } from 'react';
import { LocateFixed, Search, X } from 'lucide-react';
import { LANGUAGES } from '@/lib/i18n/translations';
import { useAetherStore } from '@/store/useAetherStore';
import type { GeoLocation } from '@/types/aether';

const PRESET_CITIES: GeoLocation[] = [
  { name: 'New Delhi', displayName: 'New Delhi, India', lat: 28.6139, lon: 77.209, country: 'India', countryCode: 'IN', admin1: 'Delhi' },
  { name: 'London', displayName: 'London, UK', lat: 51.5074, lon: -0.1278, country: 'United Kingdom', countryCode: 'GB', admin1: 'England' },
  { name: 'Los Angeles', displayName: 'Los Angeles, USA', lat: 34.0522, lon: -118.2437, country: 'United States', countryCode: 'US', admin1: 'California' },
  { name: 'Tokyo', displayName: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503, country: 'Japan', countryCode: 'JP', admin1: 'Tokyo' },
  { name: 'Nairobi', displayName: 'Nairobi, Kenya', lat: -1.2921, lon: 36.8219, country: 'Kenya', countryCode: 'KE', admin1: 'Nairobi' },
  { name: 'São Paulo', displayName: 'São Paulo, Brazil', lat: -23.5505, lon: -46.6333, country: 'Brazil', countryCode: 'BR', admin1: 'São Paulo' },
];

export function SearchLocationBar() {
  const {
    language,
    selectedLocation,
    radiusKm,
    recalculateRadiusInstant,
    prefetchLocation,
    analyzeCoordinates,
    loading,
  } = useAetherStore();
  const t = LANGUAGES[language];

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeoLocation[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = (await res.json()) as { results?: GeoLocation[] };
          setResults(data.results ?? []);
          setOpen(true);
        }
      } catch {
        // Ignore transient aborts
      } finally {
        setSearching(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  function handleSelect(loc: GeoLocation) {
    setQuery(loc.displayName);
    setOpen(false);
    void analyzeCoordinates(loc);
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void analyzeCoordinates({
          name: 'My Location',
          displayName: `Current GPS (${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)})`,
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        });
      },
      () => {},
      { timeout: 6000 }
    );
  }

  return (
    <div className="space-y-3" ref={containerRef}>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8377]" />
          <input
            type="text"
            aria-label="Search any city, town, or region globally"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => results.length > 0 && setOpen(true)}
            placeholder={`${t.searchPlaceholder} (${selectedLocation.name})...`}
            className="w-full rounded-xl border border-[#e3dfd4] bg-white py-2.5 pl-10 pr-24 text-sm text-[#1c1b18] placeholder-[#8a8377] shadow-[0_1px_2px_rgba(28,27,24,0.04)] transition focus:border-[#2b6a53] focus:outline-none focus:ring-2 focus:ring-[#2b6a53]/15 dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#f2efe9] dark:placeholder-[#8b8478] dark:focus:border-[#5ca98b]"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery('');
                setResults([]);
                setOpen(false);
              }}
              className="absolute right-16 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#8a8377] transition hover:bg-[#f6f4ee] hover:text-[#1c1b18] dark:hover:bg-[#27241f] dark:hover:text-[#f2efe9]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleUseMyLocation}
            title="Use my current GPS location"
            className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-lg border border-[#e3dfd4] bg-[#faf8f4] px-2.5 py-1 text-xs font-medium text-[#5f5a52] transition hover:border-[#2b6a53]/40 hover:text-[#2b6a53] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6] dark:hover:text-[#9bd4bc]"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">GPS</span>
          </button>

          {open && (results.length > 0 || searching) && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-[#e3dfd4] bg-white p-1.5 shadow-xl dark:border-[#332f29] dark:bg-[#1d1b18]">
              {searching && (
                <div className="px-3 py-2 text-xs text-[#8a8377]">Searching global places...</div>
              )}
              {results.map((item, idx) => (
                <button
                  key={`${item.lat}-${item.lon}-${idx}`}
                  type="button"
                  onMouseEnter={() => prefetchLocation(item)}
                  onFocus={() => prefetchLocation(item)}
                  onClick={() => handleSelect(item)}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-[#1c1b18] transition hover:bg-[#f6f4ee] dark:text-[#f2efe9] dark:hover:bg-[#27241f]"
                >
                  <span className="truncate font-medium">{item.displayName}</span>
                  <span className="ml-2 shrink-0 font-mono text-[11px] text-[#8a8377] tabular-nums">
                    {item.lat.toFixed(2)}°, {item.lon.toFixed(2)}°
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Instant client-side radius control */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#e3dfd4] bg-white px-3.5 py-2 shadow-[0_1px_2px_rgba(28,27,24,0.04)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:justify-start">
          <div className="flex items-center gap-1.5 text-xs text-[#5f5a52] dark:text-[#b9b2a6]">
            <span>{t.radiusLabel}</span>
            <span className="font-mono font-semibold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
              {radiusKm} km
            </span>
          </div>
          <input
            type="range"
            aria-label="Analysis radius in kilometers"
            min={2}
            max={25}
            step={1}
            value={radiusKm}
            onChange={(e) => recalculateRadiusInstant(Number(e.target.value))}
            className="h-1.5 w-20 cursor-pointer"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => void analyzeCoordinates(selectedLocation, radiusKm)}
            className="rounded-lg bg-[#2b6a53] px-2.5 py-1 text-xs font-medium text-white transition hover:bg-[#225442] disabled:opacity-50 dark:bg-[#3f8268] dark:hover:bg-[#4c9679]"
          >
            {loading ? '...' : 'Sync'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="mr-1 text-[#8a8377]">Featured:</span>
        {PRESET_CITIES.map((city) => {
          const active =
            Math.abs(selectedLocation.lat - city.lat) < 0.05 &&
            Math.abs(selectedLocation.lon - city.lon) < 0.05;
          return (
            <button
              key={city.name}
              type="button"
              onMouseEnter={() => prefetchLocation(city)}
              onClick={() => handleSelect(city)}
              className={`rounded-full border px-2.5 py-1 transition ${
                active
                  ? 'border-[#2b6a53] bg-[#eaf2ee] font-medium text-[#225442] dark:border-[#5ca98b] dark:bg-[#20342c] dark:text-[#9bd4bc]'
                  : 'border-[#e3dfd4] bg-white/80 text-[#5f5a52] hover:border-[#c9c3b4] hover:text-[#1c1b18] dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#b9b2a6] dark:hover:border-[#4b453d] dark:hover:text-[#f2efe9]'
              }`}
            >
              {city.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
