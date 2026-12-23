'use client';

import { useEffect, useState } from 'react';
import { Check, MapPin, Search, Shield, Sparkles, Target, Trees } from 'lucide-react';
import { classifyUsAqi } from '@/lib/science/aqi';
import { solveTargetAqiPlan } from '@/lib/science/targetAqiSolver';
import { useAetherStore } from '@/store/useAetherStore';
import type { GeoLocation, LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

export function TargetAqiPlanner({ report }: Props) {
  const { updateSimulation, setPreviewAfterPlanting, analyzeCoordinates } = useAetherStore();
  const [startingAqi, setStartingAqi] = useState<number>(report.currentAqi.usAqi);
  const [targetAqi, setTargetAqi] = useState<number>(
    report.currentAqi.usAqi > 50 ? 50 : Math.max(15, report.currentAqi.usAqi - 15)
  );
  const [appliedKey, setAppliedKey] = useState<string | null>(null);
  const [locQuery, setLocQuery] = useState('');
  const [locResults, setLocResults] = useState<GeoLocation[]>([]);
  const [locOpen, setLocOpen] = useState(false);

  useEffect(() => {
    setStartingAqi(report.currentAqi.usAqi);
    setTargetAqi(report.currentAqi.usAqi > 50 ? 50 : Math.max(15, report.currentAqi.usAqi - 15));
    setAppliedKey(null);
  }, [report.location.lat, report.location.lon, report.currentAqi.usAqi]);

  useEffect(() => {
    const trimmed = locQuery.trim();
    if (trimmed.length < 2) {
      setLocResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = (await res.json()) as { results?: GeoLocation[] };
          setLocResults(data.results ?? []);
          setLocOpen(true);
        }
      } catch {
        // Ignore transient aborts
      }
    }, 240);
    return () => clearTimeout(timer);
  }, [locQuery]);

  const plan = solveTargetAqiPlan({
    report,
    startingAqi,
    targetAqi,
  });

  const currentPlanKey = `${report.location.lat}:${startingAqi}:${targetAqi}`;
  const isApplied = appliedKey === currentPlanKey;
  const fullBadge = classifyUsAqi(plan.achievedAqiWithFullPlan);
  const req = plan.requirements;

  function handleApplyToSimulatorAndMap() {
    updateSimulation(plan.recommendedSimulation);
    setPreviewAfterPlanting(true);
    setAppliedKey(currentPlanKey);
  }

  return (
    <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.03),0_8px_24px_rgba(0,0,0,0.28)] sm:p-6">
      <div className="mb-4 flex flex-col gap-3 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29] sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-[#2b6a53] dark:text-[#5ca98b]" />
            <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
              What Is Required for an AQI at {report.location.name}
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-[#666158] dark:text-[#b9b2a6]">
            Pick or switch location, enter any AQI value and goal AQI, and see every tree, land, budget, sensor, and policy requirement
          </p>
        </div>

        <button
          type="button"
          onClick={handleApplyToSimulatorAndMap}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#2b6a53] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#225442] dark:bg-[#5ca98b] dark:text-[#141311]"
        >
          {isApplied ? <Check className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
          <span>{isApplied ? 'Applied to Simulator & Map' : 'Apply Plan to Simulator & Map'}</span>
        </button>
      </div>

      {/* Location + Given AQI + Goal AQI Controls */}
      <div className="grid gap-3 rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3.5 dark:border-[#332f29] dark:bg-[#27241f] lg:grid-cols-3">
        {/* Inline Location Selector */}
        <div className="relative">
          <label
            htmlFor="planner-location-search"
            className="block text-[11px] font-medium text-[#5f5a52] dark:text-[#b9b2a6]"
          >
            Location ({report.location.name})
          </label>
          <div className="relative mt-1.5">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a8377]" />
            <input
              id="planner-location-search"
              type="text"
              aria-label="Switch location for AQI requirements"
              value={locQuery}
              onChange={(e) => setLocQuery(e.target.value)}
              onFocus={() => locResults.length > 0 && setLocOpen(true)}
              placeholder={`Change from ${report.location.name}...`}
              className="w-full rounded-lg border border-[#e3dfd4] bg-white py-1 pl-8 pr-2.5 text-xs text-[#1c1b18] placeholder-[#8a8377] focus:border-[#2b6a53] focus:outline-none dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#f2efe9]"
            />
          </div>
          {locOpen && locResults.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-44 overflow-y-auto rounded-xl border border-[#e3dfd4] bg-white p-1 shadow-lg dark:border-[#332f29] dark:bg-[#1d1b18]">
              {locResults.map((item, idx) => (
                <button
                  key={`${item.lat}-${item.lon}-${idx}`}
                  type="button"
                  onClick={() => {
                    setLocQuery('');
                    setLocOpen(false);
                    void analyzeCoordinates(item);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-[#1c1b18] hover:bg-[#f6f4ee] dark:text-[#f2efe9] dark:hover:bg-[#27241f]"
                >
                  <span className="truncate font-medium">{item.displayName}</span>
                  <MapPin className="ml-2 h-3 w-3 shrink-0 text-[#2b6a53]" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Given / Custom AQI */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-medium text-[#5f5a52] dark:text-[#b9b2a6]">
            <label htmlFor="custom-starting-aqi">Given / Custom AQI</label>
            {startingAqi !== report.currentAqi.usAqi && (
              <button
                type="button"
                onClick={() => setStartingAqi(report.currentAqi.usAqi)}
                className="font-mono text-[10px] font-semibold text-[#2b6a53] hover:underline dark:text-[#7ec4a7]"
              >
                Use live ({report.currentAqi.usAqi})
              </button>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <input
              id="custom-starting-aqi"
              type="number"
              min={5}
              max={500}
              aria-label="Starting or custom AQI"
              value={startingAqi}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) setStartingAqi(Math.max(5, Math.min(500, v)));
              }}
              className="w-20 rounded-lg border border-[#e3dfd4] bg-white px-2 py-1 font-mono text-sm font-bold text-[#1c1b18] tabular-nums focus:border-[#2b6a53] focus:outline-none dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#f2efe9]"
            />
            {[100, 150, 220, 300].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setStartingAqi(sample)}
                className={`rounded-full border px-2 py-0.5 font-mono text-[10px] transition ${
                  startingAqi === sample
                    ? 'border-[#b86b35] bg-[#fdf5ee] font-semibold text-[#9a5223] dark:border-[#d98752] dark:bg-[#332319] dark:text-[#f0b48a]'
                    : 'border-[#e3dfd4] bg-white text-[#5f5a52] dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#b9b2a6]'
                }`}
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {/* Target Goal AQI */}
        <div>
          <label
            htmlFor="goal-target-aqi"
            className="block text-[11px] font-medium text-[#5f5a52] dark:text-[#b9b2a6]"
          >
            Target Goal AQI
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <input
              id="goal-target-aqi"
              type="number"
              min={5}
              max={450}
              aria-label="Target goal AQI"
              value={targetAqi}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) setTargetAqi(Math.max(5, Math.min(450, v)));
              }}
              className="w-20 rounded-lg border border-[#e3dfd4] bg-white px-2 py-1 font-mono text-sm font-bold text-[#2b6a53] tabular-nums focus:border-[#2b6a53] focus:outline-none dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#7ec4a7]"
            />
            {[
              { val: 25, label: '25 Clean' },
              { val: 50, label: '50 Good' },
              { val: 75, label: '75 Mod' },
              { val: 100, label: '100 Safe' },
            ].map((preset) => (
              <button
                key={preset.val}
                type="button"
                onClick={() => setTargetAqi(preset.val)}
                className={`rounded-full border px-2 py-0.5 font-mono text-[10px] transition ${
                  targetAqi === preset.val
                    ? 'border-[#2b6a53] bg-[#eaf2ee] font-semibold text-[#225442] dark:border-[#5ca98b] dark:bg-[#20342c] dark:text-[#9bd4bc]'
                    : 'border-[#e3dfd4] bg-white text-[#5f5a52] dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#b9b2a6]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Solved Outcome Tiles */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3.5 dark:border-[#332f29] dark:bg-[#27241f]">
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#8a8377]">
            <Trees className="h-3.5 w-3.5 text-[#2b6a53] dark:text-[#5ca98b]" />
            <span>Trees &amp; Land Required</span>
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-[#2b6a53] tabular-nums dark:text-[#7ec4a7]">
            {plan.treesNeeded.toLocaleString()} trees
          </div>
          <div className="mt-0.5 text-[11px] text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
            {req.hectaresNeeded.toLocaleString()} ha land · +{plan.addedCanopyPercent}% cover →{' '}
            {plan.projectedCanopyPercent}%
          </div>
        </div>

        <div className="rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3.5 dark:border-[#332f29] dark:bg-[#27241f]">
          <div className="text-[11px] uppercase tracking-wider text-[#8a8377]">
            Budget &amp; Health ROI
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
            ${(req.costAndRoi.totalInterventionBudgetUsd / 1_000_000).toFixed(1)}M
          </div>
          <div className="mt-0.5 text-[11px] text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
            Saves ${(req.costAndRoi.estimatedAnnualHealthSavingsUsd / 1_000_000).toFixed(1)}M/yr ·{' '}
            +{req.costAndRoi.estimatedLifeYearsGainedPerResident} life-yrs
          </div>
        </div>

        <div className="rounded-xl border border-[#2b6a53]/25 bg-[#eaf2ee]/70 p-3.5 dark:border-[#5ca98b]/30 dark:bg-[#20342c]/70">
          <div className="text-[11px] uppercase tracking-wider text-[#225442] dark:text-[#9bd4bc]">
            Local Plan Outcome (Trees + City Cuts)
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span className="font-mono text-xl font-bold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
              {plan.startingAqi} → {plan.achievedAqiWithFullPlan}
            </span>
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
              style={{ backgroundColor: fullBadge.colorHex }}
            >
              {fullBadge.category}
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-[#225442] tabular-nums dark:text-[#c7e9d8]">
            Trees alone: {plan.achievedAqiTreesOnly} AQI · Your goal: {plan.targetAqi} AQI
            {!plan.canReachTarget && ' (needs regional action below)'}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
        {plan.summaryText}
      </p>

      {plan.extraActionsForRemainingGap.length > 0 && (
        <div className="mt-3 rounded-xl border border-[#b86b35]/30 bg-[#fdf5ee]/80 p-3.5 text-xs dark:border-[#d98752]/30 dark:bg-[#332319]/75">
          <div className="font-semibold text-[#9a5223] dark:text-[#f0b48a]">
            How to Bridge the Remaining Gap ({plan.achievedAqiWithFullPlan} → {plan.targetAqi} AQI)
          </div>
          <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-[#5f5a52] dark:text-[#e6cfc0]">
            {plan.extraActionsForRemainingGap.map((step, idx) => (
              <li key={idx}>• {step}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Emission & Tree Actions */}
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {plan.actions.map((act) => (
          <div
            key={act.id}
            className="rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3 text-xs dark:border-[#332f29] dark:bg-[#27241f]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#1c1b18] dark:text-[#f2efe9]">{act.title}</span>
              <span className="shrink-0 rounded-full bg-[#eaf2ee] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#2b6a53] tabular-nums dark:bg-[#20342c] dark:text-[#9bd4bc]">
                {act.targetPercentOrCount}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
              {act.detail}
            </p>
          </div>
        ))}
      </div>

      {/* Complete Resource, Species, Location, Sensor & Policy Requirements Manifest */}
      <div className="mt-4 grid gap-3 border-t border-[#e3dfd4] pt-4 text-xs dark:border-[#332f29] sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3 dark:border-[#332f29] dark:bg-[#27241f]">
          <div className="font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
            Species &amp; Locations Required
          </div>
          <div className="mt-1 text-[11px] text-[#5f5a52] dark:text-[#b9b2a6]">
            <strong>Trees:</strong> {req.recommendedSpecies.join(', ') || 'Climate-matched natives'}
          </div>
          {req.priorityLocations.length > 0 && (
            <div className="mt-1 text-[11px] text-[#5f5a52] dark:text-[#b9b2a6]">
              <strong>Sites:</strong> {req.priorityLocations.join('; ')}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3 dark:border-[#332f29] dark:bg-[#27241f]">
          <div className="font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
            Sensors &amp; Indoor Gear Required
          </div>
          <div className="mt-1 text-[11px] text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
            <strong>Hyperlocal monitors:</strong> {req.sensorsNeeded} PM2.5/NO₂ nodes across schools &amp; arterial roads
          </div>
          <div className="mt-1 text-[11px] text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
            <strong>Indoor HEPA target:</strong> {req.indoorHepaAch} ACH (~{req.sampleRoomCadrM3h} m³/h CADR per 25 m² room)
          </div>
        </div>

        <div className="rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3 dark:border-[#332f29] dark:bg-[#27241f] sm:col-span-2 lg:col-span-1">
          <div className="flex items-center gap-1.5 font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
            <Shield className="h-3.5 w-3.5 text-[#2b6a53] dark:text-[#5ca98b]" />
            <span>Policies &amp; Safeguards Required</span>
          </div>
          <ul className="mt-1 space-y-1 text-[11px] text-[#5f5a52] dark:text-[#b9b2a6]">
            {req.policySafeguards.slice(0, 3).map((pol, idx) => (
              <li key={idx}>• {pol}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
