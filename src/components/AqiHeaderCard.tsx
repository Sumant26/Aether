'use client';

import type { LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

export function AqiHeaderCard({ report }: Props) {
  const { currentAqi, location, otherDetails } = report;
  const p = currentAqi.pollutants;
  const scales = currentAqi.localScales;

  const scalePercent = Math.min(98, Math.max(2, (currentAqi.usAqi / 350) * 100));

  const pollutants = [
    {
      label: 'PM2.5',
      value: `${p.pm25} µg/m³`,
      ratio: p.pm25 / 15,
      whoNote: 'Fine combustion & smoke particles',
    },
    {
      label: 'PM10',
      value: `${p.pm10} µg/m³`,
      ratio: p.pm10 / 45,
      whoNote: 'Coarse road, soil & construction dust',
    },
    {
      label: 'NO₂',
      value: `${p.no2} µg/m³`,
      ratio: p.no2 / 25,
      whoNote: 'Tailpipe & diesel traffic exhaust',
    },
    {
      label: 'O₃',
      value: `${p.o3} µg/m³`,
      ratio: p.o3 / 100,
      whoNote: 'Sunlight-driven ground-level smog',
    },
    {
      label: 'SO₂',
      value: `${p.so2} µg/m³`,
      ratio: p.so2 / 40,
      whoNote: 'Industrial coal/oil stack plumes',
    },
    {
      label: 'CO',
      value: `${p.co} µg/m³`,
      ratio: p.co / 4000,
      whoNote: 'Incomplete fuel & biomass burning',
    },
  ].sort((a, b) => b.ratio - a.ratio);

  const topPollutants = pollutants.slice(0, 3);

  return (
    <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.03),0_8px_24px_rgba(0,0,0,0.28)] sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#8a8377] dark:text-[#8b8478]">
            <span className="font-mono tabular-nums">
              {location.lat.toFixed(3)}°, {location.lon.toFixed(3)}°
            </span>
            <span>·</span>
            <span>{otherDetails.climateZone}</span>
            <span>·</span>
            <span className="capitalize">{currentAqi.confidence.replaceAll('-', ' ')}</span>
          </div>

          <h2 className="font-editorial mt-1 text-2xl font-normal tracking-tight text-[#1c1b18] dark:text-[#f2efe9] sm:text-3xl">
            {location.displayName}
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
            {currentAqi.healthAdvisory}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-[#e3dfd4] bg-[#faf8f4] px-4 py-3 dark:border-[#332f29] dark:bg-[#27241f]">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#8a8377]">
              US AQI
            </div>
            <div className="font-mono text-4xl font-bold tracking-tight text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
              {currentAqi.usAqi}
            </div>
          </div>
          <div className="h-10 w-px bg-[#e3dfd4] dark:bg-[#332f29]" />
          <div className="space-y-1">
            <span
              className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
              style={{ backgroundColor: currentAqi.colorHex }}
            >
              {currentAqi.category}
            </span>
            <div className="text-xs text-[#5f5a52] dark:text-[#b9b2a6]">
              Dominant:{' '}
              <span className="font-mono font-semibold uppercase text-[#1c1b18] dark:text-[#f2efe9]">
                {currentAqi.dominantPollutant}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 0-350+ AQI Spectrum Scale Bar */}
      <div className="mt-5">
        <div
          className="relative h-2 w-full rounded-full"
          style={{
            background:
              'linear-gradient(90deg, #2b6a53 0%, #7aa84f 14%, #d99b26 28%, #d66d32 43%, #b93848 64%, #7b2d5a 100%)',
          }}
        >
          <div
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#1c1b18] shadow-md ring-2 ring-black/10 dark:border-[#1d1b18] dark:bg-[#f2efe9] dark:ring-white/15"
            style={{ left: `${scalePercent}%` }}
            title={`Current US AQI: ${currentAqi.usAqi}`}
          />
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[#8a8377] tabular-nums">
          <span>0 Good</span>
          <span>50 Moderate</span>
          <span>100 Sensitive</span>
          <span>150 Unhealthy</span>
          <span>300+ Hazardous</span>
        </div>
      </div>

      {/* Local Standards & Metadata Strip */}
      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#e3dfd4] pt-4 dark:border-[#332f29] sm:grid-cols-4">
        <div>
          <div className="text-[11px] text-[#8a8377]">WHO Benchmark</div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
            {currentAqi.whoPm25Ratio}× limit
          </div>
          <div className="text-[11px] text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
            ~{otherDetails.healthImpact.cigarettesEquivalentPerDay} cig/day eq.
          </div>
        </div>

        <div>
          <div className="text-[11px] text-[#8a8377]">
            {scales?.primaryLocalStandardName ?? 'EU AQI'}
          </div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
            {scales?.primaryLocalValue ?? currentAqi.europeanAqi}{' '}
            <span className="font-sans text-[11px] font-normal text-[#5f5a52] dark:text-[#b9b2a6]">
              ({scales?.primaryLocalCategory ?? 'Index'})
            </span>
          </div>
          <div className="font-mono text-[10px] text-[#8a8377] tabular-nums">
            IN:{scales?.indiaNaqi ?? '-'} · EU:{currentAqi.europeanAqi} · UK:{scales?.ukDaqi ?? '-'}/10
          </div>
        </div>

        <div>
          <div className="text-[11px] text-[#8a8377]">Temperature &amp; RH</div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
            {otherDetails.weather.temperatureC} °C · {otherDetails.weather.humidityPercent}%
          </div>
          <div className="text-[11px] text-[#5f5a52] dark:text-[#b9b2a6]">Local conditions</div>
        </div>

        <div>
          <div className="text-[11px] text-[#8a8377]">Wind &amp; Inversion</div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
            {otherDetails.weather.windSpeedKmh} km/h {otherDetails.weather.windCardinal}
          </div>
          <div className="text-[11px] capitalize text-[#5f5a52] dark:text-[#b9b2a6]">
            {otherDetails.inversionRisk} trapping risk
          </div>
        </div>
      </div>

      {/* Most Elevated Pollutants Summary */}
      <div className="mt-4 rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3 text-xs dark:border-[#332f29] dark:bg-[#27241f]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
            Most Elevated Pollutants in {location.name}
          </span>
          <span className="text-[11px] text-[#8a8377]">Ranked by WHO 24h guideline ratio</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {topPollutants.map((item, idx) => (
            <div
              key={item.label}
              className="flex items-center gap-1.5 rounded-lg border border-[#e3dfd4] bg-white px-2.5 py-1 dark:border-[#332f29] dark:bg-[#1d1b18]"
            >
              <span className="font-mono text-[10px] font-bold text-[#b86b35] dark:text-[#e59d6c]">
                #{idx + 1}
              </span>
              <span className="font-semibold text-[#1c1b18] dark:text-[#f2efe9]">{item.label}</span>
              <span className="font-mono text-[11px] text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
                {item.ratio.toFixed(1)}× WHO
              </span>
              <span className="hidden text-[10px] text-[#8a8377] sm:inline">· {item.whoNote}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#e3dfd4] pt-4 dark:border-[#332f29] sm:grid-cols-6">
        {pollutants.map((item, idx) => {
          const fillPct = Math.min(100, Math.max(8, Math.round(item.ratio * 45)));
          const barColor =
            item.ratio > 2
              ? 'bg-[#b93848] dark:bg-[#e07a6e]'
              : item.ratio > 1
                ? 'bg-[#d99b26] dark:bg-[#e6b566]'
                : 'bg-[#2b6a53] dark:bg-[#5ca98b]';
          return (
            <div
              key={item.label}
              className="rounded-xl border border-[#ece8de]/70 bg-[#faf8f4] px-3 py-2 dark:border-[#2c2823] dark:bg-[#27241f]"
            >
              <div className="flex items-center justify-between text-[11px] text-[#8a8377]">
                <span className="flex items-center gap-1">
                  <span>{item.label}</span>
                  {idx < 3 && (
                    <span className="font-mono text-[9px] font-bold text-[#b86b35] dark:text-[#e59d6c]">
                      #{idx + 1}
                    </span>
                  )}
                </span>
                <span className={`h-1.5 w-1.5 rounded-full ${barColor}`} />
              </div>
              <div className="mt-0.5 font-mono text-xs font-semibold text-[#1c1b18] tabular-nums dark:text-[#f2efe9] sm:text-sm">
                {item.value}
              </div>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#e3dfd4]/70 dark:bg-[#332f29]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${fillPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
