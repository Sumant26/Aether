'use client';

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
import { simulateInterventionSeries } from '@/lib/science/forecast';
import { useAetherStore } from '@/store/useAetherStore';
import type { LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

export function AqiTrendsChart({ report }: Props) {
  const { simulation, theme } = useAetherStore();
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

  return (
    <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9] sm:text-xl">
            Historical Trajectory &amp; 2035 Outlook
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

      <div className="h-64 w-full sm:h-72">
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
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? '#1d1b18' : '#ffffff',
                borderColor: isDark ? '#332f29' : '#e3dfd4',
                borderRadius: '12px',
                color: isDark ? '#f2efe9' : '#1c1b18',
                fontSize: '12px',
                boxShadow: '0 8px 24px rgba(0,0,0,0.14)',
              }}
            />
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
    </section>
  );
}
