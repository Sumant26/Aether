'use client';

import { ArrowLeftRight, Loader2 } from 'lucide-react';
import { PeerCitiesTurnaroundPanel } from '@/components/PeerCitiesTurnaroundPanel';
import { useAetherStore } from '@/store/useAetherStore';
import type { GeoLocation, LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

const BENCHMARK_CITIES: GeoLocation[] = [
  { name: 'London', displayName: 'London, UK (ULEZ Benchmark)', lat: 51.5074, lon: -0.1278, country: 'United Kingdom', countryCode: 'GB' },
  { name: 'Beijing', displayName: 'Beijing, China (Blue Sky Turnaround)', lat: 39.9042, lon: 116.4074, country: 'China', countryCode: 'CN' },
  { name: 'Paris', displayName: 'Paris, France (ZFE Cycling Shift)', lat: 48.8566, lon: 2.3522, country: 'France', countryCode: 'FR' },
  { name: 'Tokyo', displayName: 'Tokyo, Japan (Diesel PM Law)', lat: 35.6762, lon: 139.6503, country: 'Japan', countryCode: 'JP' },
  { name: 'Singapore', displayName: 'Singapore (Garden City Transit)', lat: 1.3521, lon: 103.8198, country: 'Singapore', countryCode: 'SG' },
];

export function CityComparisonPanel({ report }: Props) {
  const { comparisonReport, comparisonLoading, loadComparisonCity } = useAetherStore();

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
              City-to-City Policy &amp; Airshed Benchmark
            </h3>
            <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
              Compare {report.location.name} side-by-side against cities with proven clean-air policies
            </p>
          </div>
          {comparisonLoading && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#5f5a52]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2b6a53]" /> Loading comparison...
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {BENCHMARK_CITIES.map((city) => {
            const active = comparisonReport?.location.name.includes(city.name);
            return (
              <button
                key={city.name}
                type="button"
                onClick={() => void loadComparisonCity(city)}
                className={`rounded-full border px-3 py-1 text-xs transition ${
                  active
                    ? 'border-[#2b6a53] bg-[#eaf2ee] font-semibold text-[#225442] dark:border-[#5ca98b] dark:bg-[#20342c] dark:text-[#9bd4bc]'
                    : 'border-[#e3dfd4] bg-[#faf8f4] text-[#5f5a52] hover:border-[#2b6a53]/40 dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]'
                }`}
              >
                Compare vs {city.name}
              </button>
            );
          })}
        </div>

        {comparisonReport ? (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#e3dfd4] text-[#8a8377] dark:border-[#332f29]">
                  <th className="py-2 font-medium">Metric</th>
                  <th className="py-2 font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                    {report.location.name}
                  </th>
                  <th className="py-2 font-semibold text-[#2b6a53] dark:text-[#7ec4a7]">
                    {comparisonReport.location.name}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ece8de] font-mono tabular-nums dark:divide-[#2c2823]">
                <tr>
                  <td className="py-2.5 font-sans text-[#5f5a52] dark:text-[#b9b2a6]">US AQI / Category</td>
                  <td className="py-2.5 font-semibold">
                    {report.currentAqi.usAqi} ({report.currentAqi.category})
                  </td>
                  <td className="py-2.5 font-semibold">
                    {comparisonReport.currentAqi.usAqi} ({comparisonReport.currentAqi.category})
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 font-sans text-[#5f5a52] dark:text-[#b9b2a6]">PM2.5 (µg/m³)</td>
                  <td className="py-2.5">{report.currentAqi.pollutants.pm25} ({report.currentAqi.whoPm25Ratio}× WHO)</td>
                  <td className="py-2.5">{comparisonReport.currentAqi.pollutants.pm25} ({comparisonReport.currentAqi.whoPm25Ratio}× WHO)</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-sans text-[#5f5a52] dark:text-[#b9b2a6]">5-Year Trend</td>
                  <td className="py-2.5">{report.historicalTrends.percentChange5Year}% ({report.historicalTrends.trendDirection})</td>
                  <td className="py-2.5">{comparisonReport.historicalTrends.percentChange5Year}% ({comparisonReport.historicalTrends.trendDirection})</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-sans text-[#5f5a52] dark:text-[#b9b2a6]">Tree Canopy %</td>
                  <td className="py-2.5">{report.treeIntelligence.canopyCoverPercent}%</td>
                  <td className="py-2.5">{comparisonReport.treeIntelligence.canopyCoverPercent}%</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-sans text-[#5f5a52] dark:text-[#b9b2a6]">2035 BAU Projection</td>
                  <td className="py-2.5">{report.futureProjection.projected2035BauAqi} AQI</td>
                  <td className="py-2.5">{comparisonReport.futureProjection.projected2035BauAqi} AQI</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-sans text-[#5f5a52] dark:text-[#b9b2a6]">Top Government Policy</td>
                  <td className="py-2.5 font-sans text-[11px]">{report.governmentInitiatives[0]?.title}</td>
                  <td className="py-2.5 font-sans text-[11px]">{comparisonReport.governmentInitiatives[0]?.title}</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-dashed border-[#e3dfd4] bg-[#faf8f4] p-4 text-xs text-[#666158] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]">
            <ArrowLeftRight className="h-4 w-4 text-[#2b6a53]" />
            <span>Select any benchmark city above to load a live side-by-side comparison.</span>
          </div>
        )}
      </section>

      <PeerCitiesTurnaroundPanel report={report} switchToCompareOnCompareClick={false} />
    </div>
  );
}
