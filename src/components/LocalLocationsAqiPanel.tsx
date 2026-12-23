'use client';

import { useState } from 'react';
import { Filter, MapPin, Radio } from 'lucide-react';
import { classifyUsAqi } from '@/lib/science/aqi';
import { useAetherStore } from '@/store/useAetherStore';
import type { LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

type AqiFilter = 'all' | 'elevated' | 'moderate' | 'good';

export function LocalLocationsAqiPanel({ report }: Props) {
  const { analyzeCoordinates } = useAetherStore();
  const [aqiFilter, setAqiFilter] = useState<AqiFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const sensors = [...(report.groundSensors ?? [])].sort((a, b) => b.usAqi - a.usAqi);

  if (sensors.length === 0) return null;

  const highest = sensors[0]!;
  const cleanest = sensors[sensors.length - 1]!;
  const q = searchTerm.trim().toLowerCase();

  const filteredSensors = sensors.filter((st) => {
    if (aqiFilter === 'elevated' && st.usAqi <= 100) return false;
    if (aqiFilter === 'moderate' && (st.usAqi <= 50 || st.usAqi > 100)) return false;
    if (aqiFilter === 'good' && st.usAqi > 50) return false;
    if (q && !st.name.toLowerCase().includes(q) && !st.provider.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  return (
    <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.03),0_8px_24px_rgba(0,0,0,0.28)] sm:p-6">
      <div className="mb-4 flex flex-col gap-2 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29] sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            AQI Across All Locations in {report.location.name}
          </h3>
          <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
            Sub-location &amp; monitoring readings within the {report.radiusKm} km airshed (ranked highest to cleanest)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
          <span className="rounded-full bg-[#fdf3f2] px-2.5 py-0.5 font-semibold text-[#8d2d23] dark:bg-[#2b1a18] dark:text-[#f4b0a8]">
            Highest: {highest.usAqi} AQI
          </span>
          <span className="rounded-full bg-[#eaf2ee] px-2.5 py-0.5 font-semibold text-[#225442] dark:bg-[#20342c] dark:text-[#9bd4bc]">
            Cleanest: {cleanest.usAqi} AQI
          </span>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Filter className="mr-0.5 h-3.5 w-3.5 text-[#8a8377]" />
          {(
            [
              { id: 'all', label: `All (${sensors.length})` },
              { id: 'elevated', label: 'Elevated (>100)' },
              { id: 'moderate', label: 'Moderate (51–100)' },
              { id: 'good', label: 'Good (≤50)' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setAqiFilter(f.id)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                aqiFilter === f.id
                  ? 'border-[#2b6a53] bg-[#eaf2ee] text-[#225442] dark:border-[#5ca98b] dark:bg-[#20342c] dark:text-[#9bd4bc]'
                  : 'border-[#e3dfd4] bg-[#faf8f4] text-[#5f5a52] hover:border-[#c9c3b4] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <input
          type="text"
          aria-label="Filter sub-locations"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Filter sub-locations..."
          className="w-full rounded-lg border border-[#e3dfd4] bg-[#faf8f4] px-2.5 py-1 text-xs text-[#1c1b18] placeholder-[#8a8377] focus:border-[#2b6a53] focus:outline-none dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#f2efe9] sm:w-48"
        />
      </div>

      {filteredSensors.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#e3dfd4] p-4 text-xs text-[#8a8377] dark:border-[#332f29]">
          No sub-locations match the active AQI filter.
        </p>
      ) : (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filteredSensors.map((st) => {
          const classified = classifyUsAqi(st.usAqi);
          const typeLabel =
            st.sensorType === 'reference-grade'
              ? 'Reference Monitor'
              : st.sensorType === 'low-cost-community'
                ? 'Community Sensor'
                : 'Spatial Grid';

          return (
            <div
              key={st.id}
              className="flex flex-col justify-between rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3.5 transition hover:border-[#2b6a53]/40 dark:border-[#332f29] dark:bg-[#27241f]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                      {st.name}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[#8a8377]">
                      <Radio className="h-3 w-3 shrink-0" />
                      <span className="truncate">{typeLabel} · {st.distanceKm} km</span>
                    </div>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums"
                    style={{ backgroundColor: classified.colorHex }}
                  >
                    {st.usAqi}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#5f5a52] dark:text-[#b9b2a6]">
                  <span className="font-medium">{classified.category}</span>
                  <span className="font-mono font-semibold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
                    {st.pm25} µg/m³ PM2.5
                  </span>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between border-t border-[#ece8de] pt-2 text-[10px] text-[#8a8377] dark:border-[#332f29]">
                <span className="font-mono tabular-nums">
                  {st.lat.toFixed(3)}°, {st.lon.toFixed(3)}°
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void analyzeCoordinates({
                      name: '',
                      displayName: st.name,
                      lat: st.lat,
                      lon: st.lon,
                    })
                  }
                  className="inline-flex items-center gap-1 font-semibold text-[#2b6a53] hover:underline dark:text-[#7ec4a7]"
                >
                  <MapPin className="h-3 w-3" />
                  Inspect
                </button>
              </div>
            </div>
          );
        })}
      </div>
      )}
    </section>
  );
}
