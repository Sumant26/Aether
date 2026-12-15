'use client';

import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAetherStore } from '@/store/useAetherStore';
import type { HourlyForecastPoint, LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

function Forecast48hTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: HourlyForecastPoint }>;
}) {
  const pt = payload?.[0]?.payload;
  if (!active || !pt) return null;

  return (
    <div className="rounded-xl border border-[#e3dfd4] bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-md dark:border-[#332f29] dark:bg-[#1d1b18]/95">
      <div className="font-mono text-[11px] font-semibold text-[#8a8377]">{pt.hourLabel}</div>
      <div className="mt-1 flex items-center justify-between gap-4">
        <span className="text-[#5f5a52] dark:text-[#b9b2a6]">US AQI</span>
        <span className="font-mono font-bold text-[#2b6a53] tabular-nums dark:text-[#7ec4a7]">
          {pt.usAqi}
        </span>
      </div>
      <div className="mt-0.5 flex items-center justify-between gap-4 font-mono text-[11px] text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
        <span>PM2.5: {pt.pm25} µg/m³</span>
        <span>O₃: {pt.o3}</span>
      </div>
    </div>
  );
}

function findBestWindowLabels(hourly: HourlyForecastPoint[], windowText: string) {
  if (hourly.length < 2) return null;
  const matches = windowText.match(/\d{2}-\d{2}\s+\d{2}:\d{2}/g);
  if (matches && matches.length >= 2) {
    const startExists = hourly.some((h) => h.hourLabel === matches[0]);
    const endExists = hourly.some((h) => h.hourLabel === matches[1]);
    if (startExists && endExists) {
      return { x1: matches[0]!, x2: matches[1]! };
    }
  }
  let bestIdx = 0;
  let bestAvg = Infinity;
  const span = Math.min(3, hourly.length - 1);
  for (let i = 0; i <= hourly.length - 1 - span; i++) {
    let sum = 0;
    for (let j = 0; j <= span; j++) sum += hourly[i + j]!.usAqi;
    if (sum < bestAvg) {
      bestAvg = sum;
      bestIdx = i;
    }
  }
  return {
    x1: hourly[bestIdx]!.hourLabel,
    x2: hourly[Math.min(hourly.length - 1, bestIdx + span)]!.hourLabel,
  };
}

export function Forecast48hAndHepaPanel({ report }: Props) {
  const theme = useAetherStore((s) => s.theme);
  const isDark = theme === 'dark';
  const [roomAreaSqM, setRoomAreaSqM] = useState(25);
  const [ceilingM, setCeilingM] = useState(2.8);

  const f48 = report.forecast48h;
  const bestWindow = findBestWindowLabels(f48.hourly, f48.bestOutdoorWindow);
  const volumeM3 = roomAreaSqM * ceilingM;
  // 5 air changes per hour (ACH) recommended when outdoor AQI > 100
  const targetAch = report.currentAqi.usAqi > 100 ? 5 : 4;
  const recommendedCadrM3h = Math.round(volumeM3 * targetAch);
  const recommendedCadrCfm = Math.round(recommendedCadrM3h * 0.5886);

  return (
    <div className="grid gap-5 xl:grid-cols-12">
      {/* 48-Hour Planner */}
      <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.03),0_8px_24px_rgba(0,0,0,0.28)] sm:p-6 xl:col-span-7">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
              48-Hour Hourly Planner
            </h3>
            <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
              Plan outdoor exercise &amp; window ventilation around cleaner hours
            </p>
          </div>
          <span className="font-mono text-xs text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
            Range: {f48.minExpectedAqi48h}–{f48.peakExpectedAqi48h} AQI
          </span>
        </div>

        <div className="mb-4 grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-xl border border-[#2b6a53]/25 bg-[#eaf2ee]/70 p-3 text-xs dark:border-[#5ca98b]/25 dark:bg-[#20342c]/70">
            <div className="font-semibold text-[#225442] dark:text-[#9bd4bc]">
              Best Outdoor / Ventilation Window
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
              {f48.bestOutdoorWindow}
            </div>
          </div>
          <div className="rounded-xl border border-[#b86b35]/25 bg-[#fdf5ee]/70 p-3 text-xs dark:border-[#d98752]/25 dark:bg-[#332319]/70">
            <div className="font-semibold text-[#9a5223] dark:text-[#f0b48a]">
              Peak Pollution Window (Avoid)
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
              {f48.worstOutdoorWindow}
            </div>
          </div>
        </div>

        <div className="h-44 min-w-0 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={f48.hourly} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="forecast48Fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={isDark ? '#5ca98b' : '#2b6a53'} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={isDark ? '#5ca98b' : '#2b6a53'} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={isDark ? '#2c2823' : '#ece8de'} />
              {bestWindow && (
                <ReferenceArea
                  x1={bestWindow.x1}
                  x2={bestWindow.x2}
                  fill={isDark ? '#5ca98b' : '#2b6a53'}
                  fillOpacity={0.12}
                  strokeOpacity={0}
                />
              )}
              <ReferenceLine
                y={50}
                stroke={isDark ? '#5ca98b' : '#2b6a53'}
                strokeDasharray="3 3"
                strokeOpacity={0.45}
              />
              {f48.peakExpectedAqi48h > 95 && (
                <ReferenceLine
                  y={100}
                  stroke={isDark ? '#e6b566' : '#d99b26'}
                  strokeDasharray="3 3"
                  strokeOpacity={0.5}
                />
              )}
              <XAxis
                dataKey="hourLabel"
                tickFormatter={(v: string) => v.slice(6)}
                interval={7}
                stroke={isDark ? '#8b8478' : '#8a8377'}
                fontSize={10}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke={isDark ? '#8b8478' : '#8a8377'}
                fontSize={10}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<Forecast48hTooltip />} />
              <Area
                type="monotone"
                dataKey="usAqi"
                name="Forecast US AQI"
                stroke={isDark ? '#5ca98b' : '#2b6a53'}
                fill="url(#forecast48Fill)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Indoor HEPA CADR Calculator */}
      <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.03),0_8px_24px_rgba(0,0,0,0.28)] sm:p-6 xl:col-span-5">
        <div className="mb-4 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29]">
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            Indoor HEPA Air Purifier Sizer
          </h3>
          <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
            Calculate exact CADR capacity needed to keep indoor air clean
          </p>
        </div>

        <div className="space-y-3.5">
          <div>
            <div className="flex justify-between text-xs">
              <span className="font-medium">Room Floor Area</span>
              <span className="font-mono font-semibold text-[#2b6a53] tabular-nums dark:text-[#7ec4a7]">
                {roomAreaSqM} m² ({Math.round(roomAreaSqM * 10.76)} sq ft)
              </span>
            </div>
            <input
              type="range"
              aria-label="Room Floor Area"
              min={10}
              max={120}
              step={5}
              value={roomAreaSqM}
              onChange={(e) => setRoomAreaSqM(Number(e.target.value))}
              className="mt-1.5 h-1.5 w-full cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="font-medium">Ceiling Height</span>
              <span className="font-mono font-semibold text-[#2b6a53] tabular-nums dark:text-[#7ec4a7]">
                {ceilingM.toFixed(1)} m
              </span>
            </div>
            <input
              type="range"
              aria-label="Ceiling Height"
              min={2.2}
              max={4.5}
              step={0.1}
              value={ceilingM}
              onChange={(e) => setCeilingM(Number(e.target.value))}
              className="mt-1.5 h-1.5 w-full cursor-pointer"
            />
          </div>

          <div className="rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-4 dark:border-[#332f29] dark:bg-[#27241f]">
            <div className="text-[11px] uppercase tracking-wider text-[#8a8377]">
              Minimum Recommended CADR ({targetAch} ACH)
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
              {recommendedCadrM3h} m³/h{' '}
              <span className="text-sm font-normal text-[#5f5a52] dark:text-[#b9b2a6]">
                ({recommendedCadrCfm} CFM)
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
              Choose a true HEPA (H13) purifier—or build a 4-filter MERV-13 Corsi-Rosenthal box
              fan cube—to cut indoor PM2.5 by ~80% when outdoor AQI exceeds 100.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
