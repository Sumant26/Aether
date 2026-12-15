'use client';

import type { LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

export function SourceAttributionPanel({ report }: Props) {
  const smoke = report.smokeTrajectory;

  return (
    <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
      <div className="mb-4 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29]">
        <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
          Pollution Drivers &amp; Airshed
        </h3>
        <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">Estimated local emission shares</p>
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

      <div
        className={`mt-5 rounded-xl border p-3.5 text-xs ${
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
    </section>
  );
}
