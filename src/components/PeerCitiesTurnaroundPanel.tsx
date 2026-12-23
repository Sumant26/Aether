'use client';

import { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Play, Sparkles } from 'lucide-react';
import {
  matchPeerCitiesForBetterAqi,
  type PeerCityCaseStudy,
} from '@/lib/science/peerCityCaseStudies';
import { useAetherStore } from '@/store/useAetherStore';
import type { LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
  switchToCompareOnCompareClick?: boolean;
}

export function PeerCitiesTurnaroundPanel({
  report,
  switchToCompareOnCompareClick = true,
}: Props) {
  const { updateSimulation, setActiveTab, loadComparisonCity } = useAetherStore();
  const [focusFilter, setFocusFilter] = useState<'all' | PeerCityCaseStudy['focusCategory']>('all');
  const [appliedId, setAppliedId] = useState<string | null>(null);

  const matches = matchPeerCitiesForBetterAqi({
    currentUsAqi: report.currentAqi.usAqi,
    dominantPollutant: report.currentAqi.dominantPollutant,
    locationName: report.location.name,
    countryCode: report.location.countryCode,
  });

  const filtered = matches.filter(
    (m) => focusFilter === 'all' || m.study.focusCategory === focusFilter
  );

  function handleApplyPreset(study: PeerCityCaseStudy) {
    const cap = report.treeIntelligence.requirementAnalysis.realisticPlantableCapacityTrees;
    updateSimulation({
      treesToPlant: Math.max(10_000, Math.round(cap * study.simulationMix.treeShareOfCapacity)),
      evAdoptionPercent: study.simulationMix.evAdoptionPercent,
      industrialScrubberPercent: study.simulationMix.industrialScrubberPercent,
      cleanCookingAndWasteBanPercent: study.simulationMix.cleanCookingAndWasteBanPercent,
      dustControlPercent: study.simulationMix.dustControlPercent,
    });
    setAppliedId(study.id);
    setActiveTab('overview');
  }

  return (
    <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.03),0_8px_24px_rgba(0,0,0,0.28)] sm:p-6">
      <div className="mb-4 flex flex-col gap-3 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29] sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            What Cities With Similar AQI Did to Clean Their Air
          </h3>
          <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
            Proven playbooks from peer cities that tackled ~{report.currentAqi.usAqi} US AQI &amp;{' '}
            {report.currentAqi.dominantPollutant.toUpperCase()} pollution
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All Strategies' },
              { id: 'transport', label: 'Clean Transit' },
              { id: 'industry', label: 'Industry & Fuel' },
              { id: 'greening', label: 'Green Corridors' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFocusFilter(f.id)}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                focusFilter === f.id
                  ? 'border-[#2b6a53] bg-[#eaf2ee] text-[#225442] dark:border-[#5ca98b] dark:bg-[#20342c] dark:text-[#9bd4bc]'
                  : 'border-[#e3dfd4] bg-[#faf8f4] text-[#5f5a52] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#e3dfd4] p-4 text-xs text-[#8a8377] dark:border-[#332f29]">
          No matched peer cities under that strategy filter—switch back to All Strategies.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map(({ study, matchReason, lessonForLocation, geoLocation }) => {
            const isApplied = appliedId === study.id;
            return (
              <div
                key={study.id}
                className="flex flex-col justify-between rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-4 dark:border-[#332f29] dark:bg-[#27241f]"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                        {study.city}, {study.country}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#8a8377]">{matchReason}</div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#eaf2ee] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#225442] dark:bg-[#20342c] dark:text-[#9bd4bc]">
                      {study.reductionHeadline}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] tabular-nums">
                    <span className="rounded-md bg-[#fdf3f2] px-2 py-0.5 text-[#8d2d23] dark:bg-[#2b1a18] dark:text-[#f4b0a8]">
                      Before: {study.beforeLabel}
                    </span>
                    <span className="text-[#8a8377]">→</span>
                    <span className="rounded-md bg-[#eaf2ee] px-2 py-0.5 text-[#225442] dark:bg-[#20342c] dark:text-[#9bd4bc]">
                      After: {study.afterLabel}
                    </span>
                  </div>

                  <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
                    {study.actionsTaken.map((act, idx) => (
                      <li key={idx} className="flex gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2b6a53] dark:text-[#5ca98b]" />
                        <span>{act}</span>
                      </li>
                    ))}
                  </ul>

                  <p className="mt-2.5 rounded-lg border border-[#2b6a53]/20 bg-white/80 px-2.5 py-2 text-[11px] leading-relaxed text-[#225442] dark:border-[#5ca98b]/20 dark:bg-[#1d1b18]/80 dark:text-[#c7e9d8]">
                    <Sparkles className="mr-1 inline h-3 w-3 text-[#2b6a53] dark:text-[#7ec4a7]" />
                    <strong>Takeaway for {report.location.name}:</strong> {lessonForLocation}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#e3dfd4] pt-2.5 dark:border-[#332f29]">
                  <button
                    type="button"
                    onClick={() => handleApplyPreset(study)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#2b6a53] px-3 py-1 text-[11px] font-medium text-white transition hover:bg-[#225442] dark:bg-[#5ca98b] dark:text-[#141311]"
                  >
                    <Play className="h-3 w-3" />
                    <span>{isApplied ? 'Applied to Simulator' : `Test ${study.city}'s Mix`}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void loadComparisonCity(geoLocation);
                      if (switchToCompareOnCompareClick) {
                        setActiveTab('compare');
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-[#e3dfd4] bg-white px-3 py-1 text-[11px] font-medium text-[#1c1b18] transition hover:border-[#2b6a53]/50 dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#f2efe9]"
                  >
                    <ArrowLeftRight className="h-3 w-3" />
                    <span>Compare Live</span>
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
