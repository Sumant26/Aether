'use client';

import { ArrowRight, Wind } from 'lucide-react';
import { useAetherStore } from '@/store/useAetherStore';
import type { LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

export function SourceAttributionPanel({ report }: Props) {
  const { setActiveTab } = useAetherStore();
  const smoke = report.smokeTrajectory;
  const { weather, inversionRisk, climateZone } = report.otherDetails;

  return (
    <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.03),0_8px_24px_rgba(0,0,0,0.28)] sm:p-6">
      <div className="mb-4 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29]">
        <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
          Factors Affecting Air Quality in {report.location.name}
        </h3>
        <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
          Estimated local emission sources, weather trapping, and upwind transport
        </p>
      </div>

      <div className="space-y-3.5">
        {report.sourceAttribution.map((src) => (
          <div key={src.category}>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#1c1b18] dark:text-[#f2efe9]">{src.category}</span>
              <span className="font-mono font-semibold text-[#b86b35] tabular-nums dark:text-[#e59d6c]">
                {src.sharePercent}%
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#efece4] dark:bg-[#2c2823]">
              <div
                className="h-full rounded-full bg-[#b86b35] dark:bg-[#d98752]"
                style={{ width: `${src.sharePercent}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#666158] dark:text-[#b9b2a6]">
              {src.explanation}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3 text-[11px] dark:border-[#332f29] dark:bg-[#27241f]">
        <div>
          <span className="text-[#8a8377]">Meteorology &amp; Dispersion</span>
          <div className="mt-0.5 flex items-center gap-1 font-mono font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
            <Wind className="h-3 w-3 text-[#2b6a53] dark:text-[#5ca98b]" />
            {weather.windSpeedKmh} km/h {weather.windCardinal} · {weather.humidityPercent}% RH
          </div>
        </div>
        <div>
          <span className="text-[#8a8377]">Climate &amp; Trapping</span>
          <div className="mt-0.5 font-semibold capitalize text-[#1c1b18] dark:text-[#f2efe9]">
            {inversionRisk} inversion · {climateZone}
          </div>
        </div>
      </div>

      <div
        className={`mt-3.5 rounded-xl border p-3.5 text-xs ${
          smoke?.hasIncomingPlume
            ? 'border-[#d9534f]/40 bg-[#fdf3f2] text-[#8d2d23] dark:border-[#e07a6e]/35 dark:bg-[#2b1a18] dark:text-[#f4b0a8]'
            : 'border-[#e3dfd4] bg-[#faf8f4] text-[#5f5a52] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]'
        }`}
      >
        <div className="font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
          Upwind Fire &amp; Smoke Arrival Forecast
        </div>
        <p className="mt-1 leading-relaxed">{report.otherDetails.transboundaryNote}</p>
      </div>

      {(report.actionPlaybook.topRecommendations ?? []).length > 0 && (
        <div className="mt-3.5 rounded-xl border border-[#2b6a53]/25 bg-[#eaf2ee]/65 p-3.5 text-xs dark:border-[#5ca98b]/25 dark:bg-[#20342c]/60">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#225442] dark:text-[#9bd4bc]">
              What We Can Do Now
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('actions')}
              className="inline-flex items-center gap-1 font-semibold text-[#2b6a53] hover:underline dark:text-[#7ec4a7]"
            >
              <span>Open Playbook</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <p className="mt-1 leading-relaxed text-[#225442]/90 dark:text-[#c7e9d8]">
            {report.actionPlaybook.topRecommendations[0]}
          </p>
        </div>
      )}
    </section>
  );
}
