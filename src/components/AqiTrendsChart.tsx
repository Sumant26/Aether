'use client';

import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, History, ShieldCheck, Table2 } from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { classifyUsAqi } from '@/lib/science/aqi';
import {
  buildHistoricalDriversAndActions,
  simulateInterventionSeries,
} from '@/lib/science/forecast';
import { useAetherStore } from '@/store/useAetherStore';
import type { LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

interface TrendTooltipPayloadItem {
  dataKey?: string;
  name?: string;
  value?: number | null;
  color?: string;
}

function TrendsCustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TrendTooltipPayloadItem[];
  label?: string | number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const visible = payload.filter((p) => p.value != null);
  if (visible.length === 0) return null;

  const bau = visible.find((p) => p.dataKey === 'bauAqi')?.value;
  const sim = visible.find((p) => p.dataKey === 'simulatedAqi')?.value;
  const savings = typeof bau === 'number' && typeof sim === 'number' ? Math.round(bau - sim) : 0;

  return (
    <div className="min-w-[175px] rounded-xl border border-[#e3dfd4] bg-white/95 px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-md dark:border-[#332f29] dark:bg-[#1d1b18]/95">
      <div className="mb-1.5 font-mono text-[11px] font-semibold text-[#8a8377]">Year {label}</div>
      <div className="space-y-1">
        {visible.map((entry) => (
          <div key={String(entry.dataKey)} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[#5f5a52] dark:text-[#b9b2a6]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? '#2b6a53' }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
      {savings > 0 && (
        <div className="mt-2 border-t border-[#ece8de] pt-1.5 font-mono text-[11px] font-semibold text-[#2b6a53] tabular-nums dark:border-[#2c2823] dark:text-[#7ec4a7]">
          Action gain: −{savings} AQI pts
        </div>
      )}
    </div>
  );
}

export function AqiTrendsChart({ report }: Props) {
  const { simulation, theme, setActiveTab } = useAetherStore();
  const [showFullYearTable, setShowFullYearTable] = useState(true);
  const [yearScope, setYearScope] = useState<'all' | 'historical' | 'projected'>('all');
  const { historicalTrends, futureProjection, treeIntelligence } = report;
  const isDark = theme === 'dark';

  const baseYear =
    historicalTrends.annualSeries[historicalTrends.annualSeries.length - 1]?.year ?? 2026;

  const liveSimSeries = simulateInterventionSeries(
    futureProjection.bauSeries,
    simulation,
    treeIntelligence.analysisAreaKm2,
    baseYear
  );

  const chartData = [
    ...historicalTrends.annualSeries.map((pt) => ({
      year: pt.year,
      historicalAqi: pt.avgAqi,
      bauAqi: pt.year === baseYear ? pt.avgAqi : null,
      simulatedAqi: pt.year === baseYear ? pt.avgAqi : null,
    })),
    ...futureProjection.bauSeries.map((pt, idx) => ({
      year: pt.year,
      historicalAqi: null,
      bauAqi: pt.avgAqi,
      simulatedAqi: liveSimSeries[idx]?.avgAqi ?? pt.avgAqi,
    })),
  ];

  const finalBau = futureProjection.bauSeries[futureProjection.bauSeries.length - 1]?.avgAqi ?? 0;
  const finalSim = liveSimSeries[liveSimSeries.length - 1]?.avgAqi ?? finalBau;
  const deltaPoints = finalBau - finalSim;

  const fallbackAnalysis = buildHistoricalDriversAndActions({
    locationName: report.location.name,
    annualSeries: historicalTrends.annualSeries,
    percentChange5Year: historicalTrends.percentChange5Year,
    trendDirection: historicalTrends.trendDirection,
    worstSeason: historicalTrends.worstSeason,
    climateZone: report.otherDetails.climateZone,
    inversionRisk: report.otherDetails.inversionRisk,
    windSpeedKmh: report.otherDetails.weather.windSpeedKmh,
    windCardinal: report.otherDetails.weather.windCardinal,
    sources: report.sourceAttribution,
    plantableTrees: treeIntelligence.requirementAnalysis.realisticPlantableCapacityTrees,
    plantableHectares: treeIntelligence.requirementAnalysis.availablePlantableHectares,
    topSpeciesNames: treeIntelligence.nativeRecommendedSpecies.map((s) => s.commonName),
    projected2035BauAqi: finalBau,
    projected2035ActionAqi: finalSim,
  });

  const affectedByFactors =
    historicalTrends.affectedByFactors && historicalTrends.affectedByFactors.length > 0
      ? historicalTrends.affectedByFactors
      : fallbackAnalysis.affectedByFactors;
  const whatWeCanDoSummary =
    historicalTrends.whatWeCanDoSummary && historicalTrends.whatWeCanDoSummary.length > 0
      ? historicalTrends.whatWeCanDoSummary
      : fallbackAnalysis.whatWeCanDoSummary;

  return (
    <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.03),0_8px_24px_rgba(0,0,0,0.28)] sm:p-6">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9] sm:text-xl">
            AQI Over the Years &amp; 2035 Outlook — {report.location.name}
          </h3>
          <p className="mt-0.5 text-xs text-[#666158] dark:text-[#b9b2a6]">
            {historicalTrends.dataNote} · {historicalTrends.worstSeason}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-[#e3dfd4] bg-[#faf8f4] px-2.5 py-1 font-mono text-[#5f5a52] tabular-nums dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]">
            5Y: {historicalTrends.percentChange5Year > 0 ? '+' : ''}
            {historicalTrends.percentChange5Year}% ({historicalTrends.trendDirection})
          </span>
          <span className="rounded-full bg-[#eaf2ee] px-2.5 py-1 font-mono font-semibold text-[#225442] tabular-nums dark:bg-[#20342c] dark:text-[#9bd4bc]">
            -{deltaPoints} AQI pts by {chartData[chartData.length - 1]?.year}
          </span>
        </div>
      </div>

      <div className="h-64 min-w-0 w-full sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="histFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={isDark ? '#7da6ba' : '#4c6b7c'} stopOpacity={0.22} />
                <stop offset="95%" stopColor={isDark ? '#7da6ba' : '#4c6b7c'} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={isDark ? '#2c2823' : '#ece8de'} />
            <XAxis
              dataKey="year"
              stroke={isDark ? '#8b8478' : '#8a8377'}
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke={isDark ? '#8b8478' : '#8a8377'}
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<TrendsCustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
            <ReferenceLine
              y={50}
              stroke={isDark ? '#5ca98b' : '#2b6a53'}
              strokeDasharray="4 4"
              strokeOpacity={0.55}
              label={{
                value: 'WHO / Good (50)',
                fill: isDark ? '#9bd4bc' : '#2b6a53',
                fontSize: 10,
                position: 'insideTopRight',
              }}
            />
            <Area
              type="monotone"
              dataKey="historicalAqi"
              name="Historical AQI"
              stroke={isDark ? '#7da6ba' : '#4c6b7c'}
              fill="url(#histFill)"
              strokeWidth={2.25}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="bauAqi"
              name="As-Is Projection (BAU)"
              stroke={isDark ? '#d98752' : '#b86b35'}
              strokeWidth={2.25}
              strokeDasharray="5 4"
              dot={{ r: 3, fill: isDark ? '#d98752' : '#b86b35' }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="simulatedAqi"
              name="With Interventions"
              stroke={isDark ? '#5ca98b' : '#2b6a53'}
              strokeWidth={2.75}
              dot={{ r: 3, fill: isDark ? '#5ca98b' : '#2b6a53' }}
              connectNulls
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Multi-Year Drivers & Local Solutions */}
      <div className="mt-5 grid gap-4 border-t border-[#e3dfd4] pt-5 dark:border-[#332f29] lg:grid-cols-2">
        <div className="rounded-xl border border-[#b86b35]/20 bg-[#fdf5ee]/65 p-4 dark:border-[#d98752]/25 dark:bg-[#2c2119]/55">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#9a5223] dark:text-[#f0b48a]">
            <History className="h-3.5 w-3.5 shrink-0" />
            <span>What Affected AQI Over the Years in {report.location.name}</span>
          </div>
          <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
            {affectedByFactors.map((factor, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#b86b35] dark:bg-[#e59d6c]" />
                <span>{factor}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#2b6a53]/20 bg-[#eaf2ee]/65 p-4 dark:border-[#5ca98b]/25 dark:bg-[#20342c]/60">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#225442] dark:text-[#9bd4bc]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>What We Can Do About It</span>
            </div>
            <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#225442]/90 dark:text-[#c7e9d8]">
              {whatWeCanDoSummary.map((action, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2b6a53] dark:bg-[#5ca98b]" />
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-3.5 flex flex-wrap gap-2 border-t border-[#2b6a53]/15 pt-3 dark:border-[#5ca98b]/20">
            <button
              type="button"
              onClick={() => setActiveTab('actions')}
              className="inline-flex items-center gap-1 rounded-full bg-[#2b6a53] px-3 py-1 text-[11px] font-medium text-white transition hover:bg-[#225442] dark:bg-[#5ca98b] dark:text-[#141311]"
            >
              <span>Full Action Playbook</span>
              <ArrowRight className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('trees')}
              className="inline-flex items-center gap-1 rounded-full border border-[#2b6a53]/30 bg-white/80 px-3 py-1 text-[11px] font-medium text-[#225442] transition hover:bg-white dark:border-[#5ca98b]/30 dark:bg-[#1d1b18]/80 dark:text-[#9bd4bc]"
            >
              <span>Native Trees &amp; Zones</span>
            </button>
          </div>
        </div>
      </div>

      {/* Complete Year-by-Year Historical & Projected Data Table */}
      <div className="mt-5 border-t border-[#e3dfd4] pt-4 dark:border-[#332f29]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
            <Table2 className="h-3.5 w-3.5 text-[#2b6a53] dark:text-[#5ca98b]" />
            <span>
              Complete Year-by-Year AQI Record ({historicalTrends.annualSeries[0]?.year}–
              {futureProjection.bauSeries[futureProjection.bauSeries.length - 1]?.year ?? baseYear})
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {showFullYearTable &&
              (
                [
                  { id: 'all', label: 'All Years' },
                  { id: 'historical', label: 'Past Only' },
                  { id: 'projected', label: 'Future Only' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setYearScope(tab.id)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                    yearScope === tab.id
                      ? 'border-[#2b6a53] bg-[#eaf2ee] text-[#225442] dark:border-[#5ca98b] dark:bg-[#20342c] dark:text-[#9bd4bc]'
                      : 'border-[#e3dfd4] bg-[#faf8f4] text-[#5f5a52] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            <button
              type="button"
              onClick={() => setShowFullYearTable((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-[#e3dfd4] bg-[#faf8f4] px-2.5 py-1 text-[11px] font-medium text-[#5f5a52] transition hover:border-[#2b6a53]/40 dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]"
            >
              <span>{showFullYearTable ? 'Hide Table' : 'Show Table'}</span>
              {showFullYearTable ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
          </div>
        </div>

        {showFullYearTable && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#e3dfd4] text-[11px] text-[#8a8377] dark:border-[#332f29]">
                  <th className="py-2 pr-3 font-medium">Year</th>
                  <th className="py-2 pr-3 font-medium">Dataset</th>
                  <th className="py-2 pr-3 font-medium">Avg AQI (Obs / BAU)</th>
                  <th className="py-2 pr-3 font-medium">With Actions</th>
                  <th className="py-2 pr-3 font-medium">Avg PM2.5</th>
                  <th className="py-2 font-medium">Min – Peak / Bounds</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ece8de] font-mono tabular-nums dark:divide-[#2c2823]">
                {yearScope !== 'projected' &&
                  historicalTrends.annualSeries.map((pt) => {
                  const badge = classifyUsAqi(pt.avgAqi);
                  return (
                    <tr key={`hist-${pt.year}`}>
                      <td className="py-2 pr-3 font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                        {pt.year}
                      </td>
                      <td className="py-2 pr-3 font-sans text-[11px] text-[#5f5a52] dark:text-[#b9b2a6]">
                        {pt.dataType === 'historical-observed'
                          ? 'Observed (CAMS)'
                          : 'Reanalysis'}
                      </td>
                      <td className="py-2 pr-3">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: badge.colorHex }}
                          />
                          {pt.avgAqi}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-[#8a8377]">—</td>
                      <td className="py-2 pr-3 text-[#5f5a52] dark:text-[#b9b2a6]">
                        {pt.avgPm25} µg/m³
                      </td>
                      <td className="py-2 text-[11px] text-[#8a8377]">
                        {pt.minAqi} – {pt.peakAqi} AQI
                      </td>
                    </tr>
                  );
                })}
                {yearScope !== 'historical' &&
                  futureProjection.bauSeries.map((pt, idx) => {
                  const simPt = liveSimSeries[idx];
                  const bauBadge = classifyUsAqi(pt.avgAqi);
                  const simBadge = simPt ? classifyUsAqi(simPt.avgAqi) : null;
                  return (
                    <tr
                      key={`fut-${pt.year}`}
                      className="bg-[#faf8f4]/60 dark:bg-[#27241f]/40"
                    >
                      <td className="py-2 pr-3 font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                        {pt.year}
                      </td>
                      <td className="py-2 pr-3 font-sans text-[11px] font-medium text-[#b86b35] dark:text-[#e59d6c]">
                        Projected
                      </td>
                      <td className="py-2 pr-3">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#b86b35] dark:text-[#e59d6c]">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: bauBadge.colorHex }}
                          />
                          {pt.avgAqi}
                        </span>
                      </td>
                      <td className="py-2 pr-3">
                        {simPt && simBadge ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#2b6a53] dark:text-[#7ec4a7]">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: simBadge.colorHex }}
                            />
                            {simPt.avgAqi} ({simPt.avgPm25} µg/m³)
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2 pr-3 text-[#5f5a52] dark:text-[#b9b2a6]">
                        {pt.avgPm25} µg/m³
                      </td>
                      <td className="py-2 text-[11px] text-[#8a8377]">
                        {pt.confidenceInterval
                          ? `${pt.confidenceInterval[0]} – ${pt.confidenceInterval[1]} CI`
                          : `${pt.minAqi} – ${pt.peakAqi} AQI`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
