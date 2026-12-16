'use client';

import { useEffect, useState } from 'react';
import * as turf from '@turf/turf';
import { Bike, Footprints, Loader2, Route } from 'lucide-react';
import { LANGUAGES } from '@/lib/i18n/translations';
import { useAetherStore } from '@/store/useAetherStore';
import type { LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

export function CleanRoutePanel({ report }: Props) {
  const {
    language,
    commuteRoutes,
    routeLoading,
    planCleanRoutes,
    clearCommuteRoutes,
  } = useAetherStore();
  const t = LANGUAGES[language];

  const center = turf.point([report.location.lon, report.location.lat]);
  const defaultDest = turf.destination(center, 2.6, 52, { units: 'kilometers' });

  const [fromLat, setFromLat] = useState(report.location.lat);
  const [fromLon, setFromLon] = useState(report.location.lon);
  const [toLat, setToLat] = useState(
    Math.round(defaultDest.geometry.coordinates[1]! * 10000) / 10000
  );
  const [toLon, setToLon] = useState(
    Math.round(defaultDest.geometry.coordinates[0]! * 10000) / 10000
  );
  const [mode, setMode] = useState<'foot' | 'cycling'>('foot');

  useEffect(() => {
    const nextCenter = turf.point([report.location.lon, report.location.lat]);
    const nextDest = turf.destination(nextCenter, 2.6, 52, { units: 'kilometers' });
    setFromLat(Number(report.location.lat.toFixed(4)));
    setFromLon(Number(report.location.lon.toFixed(4)));
    setToLat(Math.round(nextDest.geometry.coordinates[1]! * 10000) / 10000);
    setToLon(Math.round(nextDest.geometry.coordinates[0]! * 10000) / 10000);
  }, [report.location.lat, report.location.lon]);

  function applySampleCorridor(bearing: number, distKm: number) {
    const dest = turf.destination(center, distKm, bearing, { units: 'kilometers' });
    setFromLat(Number(report.location.lat.toFixed(4)));
    setFromLon(Number(report.location.lon.toFixed(4)));
    setToLat(Number(dest.geometry.coordinates[1]!.toFixed(4)));
    setToLon(Number(dest.geometry.coordinates[0]!.toFixed(4)));
  }

  return (
    <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
      <div className="mb-4 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29]">
        <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
          {t.sections.cleanRouteTitle}
        </h3>
        <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
          Compares alternative walking or cycling paths in {report.location.name} by nearby sensor PM2.5 and tree canopy shade
        </p>
      </div>

      <div className="grid gap-3 rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-4 dark:border-[#332f29] dark:bg-[#27241f] sm:grid-cols-2">
        <div>
          <label className="block text-[11px] font-medium text-[#5f5a52] dark:text-[#b9b2a6]">
            Origin (Lat, Lon)
          </label>
          <div className="mt-1 flex gap-2">
            <input
              type="number"
              step="0.0001"
              aria-label="Origin Latitude"
              value={fromLat}
              onChange={(e) => setFromLat(Number(e.target.value))}
              className="w-full rounded-lg border border-[#e3dfd4] bg-white px-2.5 py-1.5 font-mono text-xs dark:border-[#332f29] dark:bg-[#1d1b18]"
            />
            <input
              type="number"
              step="0.0001"
              aria-label="Origin Longitude"
              value={fromLon}
              onChange={(e) => setFromLon(Number(e.target.value))}
              className="w-full rounded-lg border border-[#e3dfd4] bg-white px-2.5 py-1.5 font-mono text-xs dark:border-[#332f29] dark:bg-[#1d1b18]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#5f5a52] dark:text-[#b9b2a6]">
            Destination (Lat, Lon)
          </label>
          <div className="mt-1 flex gap-2">
            <input
              type="number"
              step="0.0001"
              aria-label="Destination Latitude"
              value={toLat}
              onChange={(e) => setToLat(Number(e.target.value))}
              className="w-full rounded-lg border border-[#e3dfd4] bg-white px-2.5 py-1.5 font-mono text-xs dark:border-[#332f29] dark:bg-[#1d1b18]"
            />
            <input
              type="number"
              step="0.0001"
              aria-label="Destination Longitude"
              value={toLon}
              onChange={(e) => setToLon(Number(e.target.value))}
              className="w-full rounded-lg border border-[#e3dfd4] bg-white px-2.5 py-1.5 font-mono text-xs dark:border-[#332f29] dark:bg-[#1d1b18]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <button
            type="button"
            onClick={() => setMode('foot')}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs ${
              mode === 'foot'
                ? 'border-[#2b6a53] bg-[#eaf2ee] font-semibold text-[#225442] dark:border-[#5ca98b] dark:bg-[#20342c] dark:text-[#9bd4bc]'
                : 'border-[#e3dfd4] bg-white text-[#5f5a52] dark:border-[#332f29] dark:bg-[#1d1b18]'
            }`}
          >
            <Footprints className="h-3.5 w-3.5" /> Walking
          </button>
          <button
            type="button"
            onClick={() => setMode('cycling')}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs ${
              mode === 'cycling'
                ? 'border-[#2b6a53] bg-[#eaf2ee] font-semibold text-[#225442] dark:border-[#5ca98b] dark:bg-[#20342c] dark:text-[#9bd4bc]'
                : 'border-[#e3dfd4] bg-white text-[#5f5a52] dark:border-[#332f29] dark:bg-[#1d1b18]'
            }`}
          >
            <Bike className="h-3.5 w-3.5" /> Cycling
          </button>

          <button
            type="button"
            onClick={() => applySampleCorridor(210, 2.8)}
            className="rounded-full border border-[#e3dfd4] bg-white px-2.5 py-1 text-[11px] text-[#5f5a52] hover:text-[#1c1b18] dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#b9b2a6]"
          >
            Sample SW Corridor
          </button>

          <div className="ml-auto flex gap-2">
            {commuteRoutes.length > 0 && (
              <button
                type="button"
                onClick={clearCommuteRoutes}
                className="rounded-full border border-[#e3dfd4] px-3 py-1.5 text-xs text-[#5f5a52] dark:border-[#332f29]"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              disabled={routeLoading}
              onClick={() => void planCleanRoutes({ fromLat, fromLon, toLat, toLon, mode })}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2b6a53] px-4 py-1.5 text-xs font-medium text-white transition hover:bg-[#225442] disabled:opacity-50 dark:bg-[#5ca98b] dark:text-[#141311]"
            >
              {routeLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Route className="h-3.5 w-3.5" />}
              Find Cleanest Route
            </button>
          </div>
        </div>
      </div>

      {commuteRoutes.length > 0 && (
        <div className="mt-4 space-y-2.5">
          {commuteRoutes.map((route) => (
            <div
              key={route.id}
              className={`rounded-xl border p-3.5 ${
                route.isCleanest
                  ? 'border-[#2b6a53] bg-[#eaf2ee]/70 dark:border-[#5ca98b] dark:bg-[#20342c]/70'
                  : 'border-[#e3dfd4] bg-[#faf8f4] dark:border-[#332f29] dark:bg-[#27241f]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                  {route.label}
                </span>
                <span className="font-mono text-xs font-bold text-[#2b6a53] tabular-nums dark:text-[#7ec4a7]">
                  {route.estimatedAvgPm25} µg/m³ avg PM2.5
                </span>
              </div>
              <div className="mt-1 flex flex-wrap gap-3 font-mono text-[11px] text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
                <span>{route.distanceKm} km</span>
                <span>{route.durationMin} min</span>
                <span>Canopy shade: {route.canopyShadePercent}%</span>
                <span>Exposure score: {route.exposureScore}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
