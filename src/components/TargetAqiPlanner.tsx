'use client';

import { useEffect, useState } from 'react';
import { Check, Sparkles, Target, Trees } from 'lucide-react';
import { classifyUsAqi } from '@/lib/science/aqi';
import { solveTargetAqiPlan } from '@/lib/science/targetAqiSolver';
import { useAetherStore } from '@/store/useAetherStore';
import type { LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

export function TargetAqiPlanner({ report }: Props) {
  const { updateSimulation, setPreviewAfterPlanting } = useAetherStore();
  const [startingAqi, setStartingAqi] = useState<number>(report.currentAqi.usAqi);
  const [targetAqi, setTargetAqi] = useState<number>(
    report.currentAqi.usAqi > 50 ? 50 : Math.max(15, report.currentAqi.usAqi - 15)
  );
  const [appliedKey, setAppliedKey] = useState<string | null>(null);

  useEffect(() => {
    setStartingAqi(report.currentAqi.usAqi);
    setTargetAqi(report.currentAqi.usAqi > 50 ? 50 : Math.max(15, report.currentAqi.usAqi - 15));
    setAppliedKey(null);
  }, [report.location.lat, report.location.lon, report.currentAqi.usAqi]);

  const plan = solveTargetAqiPlan({
    report,
    startingAqi,
    targetAqi,
  });

  const currentPlanKey = `${report.location.lat}:${startingAqi}:${targetAqi}`;
  const isApplied = appliedKey === currentPlanKey;
  const fullBadge = classifyUsAqi(plan.achievedAqiWithFullPlan);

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
              Target AQI Calculator — How Many Trees &amp; Actions Needed
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-[#666158] dark:text-[#b9b2a6]">
            Enter any starting AQI and goal AQI for {report.location.name} to calculate exact tree counts and emission actions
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

      {/* Inputs: Starting/Custom AQI + Target AQI */}
      <div className="grid gap-3 rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3.5 dark:border-[#332f29] dark:bg-[#27241f] sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between text-[11px] font-medium text-[#5f5a52] dark:text-[#b9b2a6]">
            <label htmlFor="custom-starting-aqi">Starting / Custom AQI</label>
            {startingAqi !== report.currentAqi.usAqi && (
              <button
                type="button"
                onClick={() => setStartingAqi(report.currentAqi.usAqi)}
                className="font-mono text-[10px] font-semibold text-[#2b6a53] hover:underline dark:text-[#7ec4a7]"
              >
                Reset to live ({report.currentAqi.usAqi})
              </button>
            )}
          </div>
          <div className="mt-1.5 flex items-center gap-2">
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
              className="w-24 rounded-lg border border-[#e3dfd4] bg-white px-2.5 py-1 font-mono text-sm font-bold text-[#1c1b18] tabular-nums focus:border-[#2b6a53] focus:outline-none dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#f2efe9]"
            />
            <div className="flex flex-wrap gap-1">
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
        </div>

        <div>
          <label
            htmlFor="goal-target-aqi"
            className="block text-[11px] font-medium text-[#5f5a52] dark:text-[#b9b2a6]"
          >
            Target Goal AQI
          </label>
          <div className="mt-1.5 flex items-center gap-2">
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
              className="w-24 rounded-lg border border-[#e3dfd4] bg-white px-2.5 py-1 font-mono text-sm font-bold text-[#2b6a53] tabular-nums focus:border-[#2b6a53] focus:outline-none dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#7ec4a7]"
            />
            <div className="flex flex-wrap gap-1">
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
      </div>

      {/* Solved Outcome Tiles */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3.5 dark:border-[#332f29] dark:bg-[#27241f]">
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#8a8377]">
            <Trees className="h-3.5 w-3.5 text-[#2b6a53] dark:text-[#5ca98b]" />
            <span>Trees Needed</span>
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-[#2b6a53] tabular-nums dark:text-[#7ec4a7]">
            {plan.treesNeeded.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
            +{plan.addedCanopyPercent}% cover → {plan.projectedCanopyPercent}% total (Trees-only offset: ~
            {plan.theoreticalTreesAlone.toLocaleString()})
          </div>
        </div>

        <div className="rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3.5 dark:border-[#332f29] dark:bg-[#27241f]">
          <div className="text-[11px] uppercase tracking-wider text-[#8a8377]">
            AQI With Trees Alone
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
            {plan.startingAqi} → {plan.achievedAqiTreesOnly}
          </div>
          <div className="mt-0.5 text-[11px] text-[#5f5a52] dark:text-[#b9b2a6]">
            {plan.treesAloneSufficient
              ? 'Trees alone can hit your target'
              : 'Needs source emission cuts below too'}
          </div>
        </div>

        <div className="rounded-xl border border-[#2b6a53]/25 bg-[#eaf2ee]/70 p-3.5 dark:border-[#5ca98b]/30 dark:bg-[#20342c]/70">
          <div className="text-[11px] uppercase tracking-wider text-[#225442] dark:text-[#9bd4bc]">
            AQI With Trees + Actions
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span className="font-mono text-xl font-bold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
              {plan.achievedAqiWithFullPlan}
            </span>
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
              style={{ backgroundColor: fullBadge.colorHex }}
            >
              {fullBadge.category}
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-[#225442] tabular-nums dark:text-[#c7e9d8]">
            Goal: {plan.targetAqi} AQI ({plan.canReachTarget ? 'Achievable' : 'Max practical cut'})
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
        {plan.summaryText}
      </p>

      {/* Action Checklist */}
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
    </section>
  );
}
