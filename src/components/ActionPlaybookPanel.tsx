'use client';

import { useState } from 'react';
import { getZonePlantingPrescription } from '@/lib/geo/plantingGuide';
import { useAetherStore } from '@/store/useAetherStore';
import type { ActionStep, LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

export function ActionPlaybookPanel({ report }: Props) {
  const { selectedZoneId, setSelectedZoneId } = useAetherStore();
  const [timeframeFilter, setTimeframeFilter] = useState<'all' | ActionStep['timeframe']>('all');
  const [costFilter, setCostFilter] = useState<'all' | ActionStep['costTier']>('all');
  const [ownerFilter, setOwnerFilter] = useState<'all' | ActionStep['owner']>('all');
  const { actionPlaybook } = report;

  const filteredActions = actionPlaybook.whatToDo.filter((step) => {
    if (timeframeFilter !== 'all' && step.timeframe !== timeframeFilter) return false;
    if (costFilter !== 'all' && step.costTier !== costFilter) return false;
    if (ownerFilter !== 'all' && step.owner !== ownerFilter) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Priority Recommendations */}
      <section className="rounded-2xl border border-[#2b6a53]/25 bg-[#eaf2ee]/65 p-5 dark:border-[#5ca98b]/25 dark:bg-[#20342c]/65 sm:p-6">
        <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
          Priority Recommendations for {report.location.name}
        </h3>
        <ol className="mt-3 space-y-2 text-xs leading-relaxed text-[#225442] dark:text-[#c7e9d8] sm:text-sm">
          {actionPlaybook.topRecommendations.map((rec, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="font-mono font-bold tabular-nums">{i + 1}.</span>
              <span>{rec}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Budget, Health & ROI Estimator */}
      {actionPlaybook.costAndRoi && (
        <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
          <div className="mb-4 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29]">
            <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
              Budget &amp; Health ROI Estimate
            </h3>
            <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
              {actionPlaybook.costAndRoi.methodologyNote}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#8a8377]">
                3-Year Tree Program
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
                ${(actionPlaybook.costAndRoi.estimatedTreeProgramUsd / 1_000_000).toFixed(2)}M
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#8a8377]">
                Transit &amp; Industry Co-Fund
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
                ${(actionPlaybook.costAndRoi.estimatedTransitAndIndustryUsd / 1_000_000).toFixed(2)}M
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#8a8377]">
                Life Expectancy Gain (AQLI)
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-[#2b6a53] tabular-nums dark:text-[#7ec4a7]">
                +{actionPlaybook.costAndRoi.estimatedLifeYearsGainedPerResident} yrs/person
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#8a8377]">
                Annual Health Savings
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-[#b86b35] tabular-nums dark:text-[#e59d6c]">
                ${(actionPlaybook.costAndRoi.estimatedAnnualHealthSavingsUsd / 1_000_000).toFixed(2)}M/yr
              </div>
              <div className="text-[11px] text-[#8a8377]">
                Est. payback: {actionPlaybook.costAndRoi.paybackYearsEstimate} yrs
              </div>
            </div>
          </div>
        </section>
      )}

      {/* How to Keep AQI Always Good */}
      <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
        <div className="mb-4 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29]">
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            How to Keep AQI Always Good (Permanent Safeguards)
          </h3>
          <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
            Long-term policies and habits so air stays clean permanently as the city grows
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {(actionPlaybook.keepAqiGoodForever ?? []).map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-4 dark:border-[#332f29] dark:bg-[#27241f]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                  {item.title}
                </span>
                <span className="shrink-0 rounded-full bg-[#eaf2ee] px-2 py-0.5 text-[10px] font-medium uppercase text-[#2b6a53] dark:bg-[#20342c] dark:text-[#9bd4bc]">
                  {item.cadence}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* What To Do + Where To Do It */}
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">What To Do</h3>

          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Timeframes' },
                  { id: 'immediate-0-6m', label: '0–6 Months' },
                  { id: 'medium-1-3y', label: '1–3 Years' },
                  { id: 'long-3-10y', label: '3–10 Years' },
                ] as const
              ).map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setTimeframeFilter(tf.id)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                    timeframeFilter === tf.id
                      ? 'border-[#2b6a53] bg-[#eaf2ee] text-[#225442] dark:border-[#5ca98b] dark:bg-[#20342c] dark:text-[#9bd4bc]'
                      : 'border-[#e3dfd4] bg-[#faf8f4] text-[#5f5a52] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Any Cost' },
                  { id: 'low', label: 'Low Cost' },
                  { id: 'moderate', label: 'Moderate' },
                  { id: 'high', label: 'High' },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCostFilter(c.id)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                    costFilter === c.id
                      ? 'border-[#b86b35] bg-[#fdf5ee] text-[#9a5223] dark:border-[#d98752] dark:bg-[#332319] dark:text-[#f0b48a]'
                      : 'border-[#e3dfd4] bg-[#faf8f4] text-[#5f5a52] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
              <select
                aria-label="Filter actions by owner"
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value as 'all' | ActionStep['owner'])}
                className="ml-auto rounded-lg border border-[#e3dfd4] bg-[#faf8f4] px-2 py-0.5 text-[11px] text-[#5f5a52] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]"
              >
                <option value="all">All Owners</option>
                <option value="municipality">Municipality</option>
                <option value="national-gov">National Gov</option>
                <option value="industry">Industry</option>
                <option value="citizens">Citizens</option>
              </select>
            </div>
          </div>

          <div className="mt-3 divide-y divide-[#ece8de] dark:divide-[#2c2823]">
            {filteredActions.length === 0 ? (
              <p className="py-4 text-xs text-[#8a8377]">
                No actions match these filters. Try resetting timeframe, cost, or owner.
              </p>
            ) : (
            filteredActions.map((step) => (
              <div key={step.title} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1c1b18] dark:text-[#f2efe9] sm:text-sm">
                    {step.title}
                  </span>
                  <span className="rounded-full bg-[#eaf2ee] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#2b6a53] tabular-nums dark:bg-[#20342c] dark:text-[#9bd4bc]">
                    -{step.expectedAqiReductionPercent}% AQI
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
                  {step.description}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-[10px] uppercase tracking-wider text-[#8a8377]">
                  <span>{step.timeframe}</span>
                  <span>·</span>
                  <span>Cost: {step.costTier}</span>
                  <span>·</span>
                  <span>{step.owner}</span>
                </div>
              </div>
            )))}
          </div>
        </section>

        <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            Where To Add Trees &amp; Gardens (Click to Highlight)
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#666158] dark:text-[#b9b2a6]">
            {actionPlaybook.whereToDoIt.summary}
          </p>
          <div className="mt-4 space-y-2.5">
            {actionPlaybook.whereToDoIt.zones.map((zone) => {
              const active = selectedZoneId === zone.id;
              const rx = getZonePlantingPrescription(
                zone,
                report.otherDetails.climateZone,
                report.otherDetails.weather.windCardinal
              );
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => setSelectedZoneId(active ? null : zone.id)}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-[#b86b35] bg-[#fdf7f3] dark:border-[#d98752] dark:bg-[#332319]'
                      : 'border-[#e3dfd4] bg-[#faf8f4] hover:border-[#c9c3b4] dark:border-[#332f29] dark:bg-[#27241f] dark:hover:border-[#4b453d]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {zone.satelliteSnapshotUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={zone.satelliteSnapshotUrl}
                        alt={`Aerial view of ${zone.label}`}
                        loading="lazy"
                        className="h-16 w-20 shrink-0 rounded-lg border border-[#e3dfd4] object-cover dark:border-[#332f29]"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#1c1b18] dark:text-[#f2efe9] sm:text-sm">
                          {zone.label}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] font-semibold text-[#2b6a53] tabular-nums dark:text-[#7ec4a7]">
                          {zone.priorityScore}/100
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-xs text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
                        {zone.areaHectares} ha · +{zone.estimatedTrees.toLocaleString()} native trees
                      </div>
                      {(zone.recommendedTrees ?? []).length > 0 && (
                        <div className="mt-1 text-[11px] text-[#2b6a53] dark:text-[#9bd4bc]">
                          Plant: {(zone.recommendedTrees ?? []).join(', ')}
                        </div>
                      )}
                      <div className="mt-1 text-[11px] text-[#5f5a52] dark:text-[#b9b2a6]">
                        <strong>How:</strong> {rx.methodTitle} ({rx.spacing})
                        {rx.centerLat != null && rx.centerLon != null && (
                          <span className="ml-1.5 font-mono text-[10px] text-[#8a8377] tabular-nums">
                            · {rx.centerLat.toFixed(3)}°, {rx.centerLon.toFixed(3)}°
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#666158] dark:text-[#b9b2a6]">
                        {zone.rationale}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* How To Execute + Other Ways */}
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            How To Execute It
          </h3>
          <ol className="mt-3 divide-y divide-[#ece8de] text-xs leading-relaxed text-[#5f5a52] dark:divide-[#2c2823] dark:text-[#b9b2a6]">
            {actionPlaybook.howToDoIt.map((step, i) => (
              <li key={i} className="py-3 first:pt-0 last:pb-0">
                {step}
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            Other Ways Beyond Trees
          </h3>
          <div className="mt-3 divide-y divide-[#ece8de] dark:divide-[#2c2823]">
            {actionPlaybook.otherWays.map((way) => (
              <div key={way.title} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                    {way.title}
                  </span>
                  <span className="rounded-full bg-[#efece4] px-2 py-0.5 text-[10px] uppercase text-[#5f5a52] dark:bg-[#27241f] dark:text-[#b9b2a6]">
                    {way.category}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#666158] dark:text-[#b9b2a6]">{way.impactSummary}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
