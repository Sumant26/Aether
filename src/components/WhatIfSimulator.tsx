'use client';

import { RotateCcw } from 'lucide-react';
import { useAetherStore } from '@/store/useAetherStore';
import type { LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

export function WhatIfSimulator({ report }: Props) {
  const { simulation, updateSimulation, resetSimulation } = useAetherStore();
  const inAirshedCapacity = Math.max(
    10_000,
    report.treeIntelligence.requirementAnalysis.realisticPlantableCapacityTrees
  );
  const maxPlantable = Math.max(1_000_000, inAirshedCapacity * 2, simulation.treesToPlant);

  const sliders = [
    {
      label: 'Native Trees Planted',
      value: simulation.treesToPlant,
      max: maxPlantable,
      step: Math.max(1_000, Math.round(maxPlantable / 50)),
      unit: ' trees',
      allowCustomNumber: true,
      onChange: (val: number) => updateSimulation({ treesToPlant: Math.max(0, Math.round(val)) }),
      hint: `In-airshed open capacity: ${inAirshedCapacity.toLocaleString()} trees — enter any custom tree count`,
    },
    {
      label: 'EV & Clean Transit Shift',
      value: simulation.evAdoptionPercent,
      max: 100,
      step: 5,
      unit: '%',
      onChange: (val: number) => updateSimulation({ evAdoptionPercent: val }),
      hint: 'Electrifying buses, 2/3-wheelers & freight cuts NO₂ + PM2.5.',
    },
    {
      label: 'Industrial Scrubbers & Clean Power',
      value: simulation.industrialScrubberPercent,
      max: 100,
      step: 5,
      unit: '%',
      onChange: (val: number) => updateSimulation({ industrialScrubberPercent: val }),
      hint: 'Baghouse filters, SO₂ scrubbers & clean industrial heat.',
    },
    {
      label: 'Clean Cooking & Zero Waste Burning',
      value: simulation.cleanCookingAndWasteBanPercent,
      max: 100,
      step: 5,
      unit: '%',
      onChange: (val: number) => updateSimulation({ cleanCookingAndWasteBanPercent: val }),
      hint: 'Prevents seasonal biomass & open trash smoke plumes.',
    },
    {
      label: 'Road & Construction Dust Control',
      value: simulation.dustControlPercent,
      max: 100,
      step: 5,
      unit: '%',
      onChange: (val: number) => updateSimulation({ dustControlPercent: val }),
      hint: 'Mechanized sweeping, water misting & covered haulage.',
    },
  ];

  return (
    <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
      <div className="mb-4 flex items-center justify-between border-b border-[#e3dfd4] pb-3 dark:border-[#332f29]">
        <div>
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            Intervention Simulator
          </h3>
          <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
            Adjust levers to bend the 2035 trajectory
          </p>
        </div>
        <button
          type="button"
          onClick={resetSimulation}
          className="inline-flex items-center gap-1 rounded-full border border-[#e3dfd4] bg-[#faf8f4] px-2.5 py-1 text-xs font-medium text-[#5f5a52] transition hover:border-[#2b6a53]/40 hover:text-[#1c1b18] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6] dark:hover:text-[#f2efe9]"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      <div className="divide-y divide-[#ece8de] dark:divide-[#2c2823]">
        {sliders.map((item) => (
          <div key={item.label} className="py-3 first:pt-0 last:pb-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#1c1b18] dark:text-[#f2efe9]">{item.label}</span>
              {'allowCustomNumber' in item && item.allowCustomNumber ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    aria-label="Custom trees planted count"
                    value={item.value}
                    onChange={(e) => {
                      const parsed = Number(e.target.value);
                      if (Number.isFinite(parsed)) item.onChange(parsed);
                    }}
                    className="w-28 rounded-lg border border-[#e3dfd4] bg-[#faf8f4] px-2 py-0.5 text-right font-mono text-xs font-semibold text-[#2b6a53] tabular-nums focus:border-[#2b6a53] focus:outline-none dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#7ec4a7]"
                  />
                  <span className="text-[11px] text-[#8a8377]">trees</span>
                </div>
              ) : (
                <span className="font-mono font-semibold text-[#2b6a53] tabular-nums dark:text-[#7ec4a7]">
                  {item.value.toLocaleString()}
                  {item.unit}
                </span>
              )}
            </div>
            <input
              type="range"
              aria-label={item.label}
              min={0}
              max={item.max}
              step={item.step}
              value={Math.min(item.value, item.max)}
              onChange={(e) => item.onChange(Number(e.target.value))}
              className="mt-2 h-1.5 w-full cursor-pointer"
            />
            <p className="mt-1 text-[11px] text-[#8a8377] dark:text-[#8b8478]">{item.hint}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
