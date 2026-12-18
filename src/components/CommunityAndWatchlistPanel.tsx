'use client';

import { useEffect, useState } from 'react';
import { Bell, Sprout, Trash2 } from 'lucide-react';
import { useAetherStore } from '@/store/useAetherStore';
import type { LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

export function CommunityAndWatchlistPanel({ report }: Props) {
  const {
    watchlist,
    treePlantings,
    saveToWatchlist,
    removeFromWatchlist,
    analyzeCoordinates,
    logTreePlanting,
    updateTreeSurvival,
  } = useAetherStore();

  const [threshold, setThreshold] = useState(100);
  const [speciesName, setSpeciesName] = useState(
    report.treeIntelligence.nativeRecommendedSpecies[0]?.commonName ?? 'Native Canopy'
  );
  const [treeCount, setTreeCount] = useState(25);
  const [plantedBy, setPlantedBy] = useState('Neighborhood Drive');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setSpeciesName(
      report.treeIntelligence.nativeRecommendedSpecies[0]?.commonName ?? 'Native Canopy'
    );
  }, [report.location.lat, report.location.lon, report.treeIntelligence.nativeRecommendedSpecies]);

  async function handleLogSubmit(e: React.FormEvent) {
    e.preventDefault();
    await logTreePlanting({ speciesName, treeCount, plantedBy, notes });
    setNotes('');
  }

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      {/* Saved Watchlist & Spike Alerts */}
      <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
        <div className="mb-4 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29]">
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            Saved Watchlist &amp; AQI Spike Alerts
          </h3>
          <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
            Pin cities or neighborhoods and set custom AQI warning thresholds
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3 dark:border-[#332f29] dark:bg-[#27241f]">
          <label className="text-xs text-[#5f5a52] dark:text-[#b9b2a6]">
            Alert above AQI:
            <input
              type="number"
              min={25}
              max={400}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="ml-2 w-16 rounded-lg border border-[#e3dfd4] bg-white px-2 py-1 font-mono text-xs text-[#1c1b18] dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#f2efe9]"
            />
          </label>
          <button
            type="button"
            onClick={() => void saveToWatchlist(threshold)}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#2b6a53] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#225442] dark:bg-[#5ca98b] dark:text-[#141311]"
          >
            <Bell className="h-3.5 w-3.5" />
            Save {report.location.name}
          </button>
        </div>

        <div className="mt-4 divide-y divide-[#ece8de] dark:divide-[#2c2823]">
          {watchlist.length === 0 ? (
            <p className="py-4 text-xs text-[#8a8377]">
              No locations saved yet. Click Save above to monitor {report.location.name}.
            </p>
          ) : (
            watchlist.map((item) => {
              const breached =
                item.lastUsAqi != null && item.lastUsAqi >= item.alertThresholdAqi;
              return (
                <div key={item.id} className="flex items-center justify-between gap-2 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      void analyzeCoordinates({
                        name: item.name,
                        displayName: item.displayName,
                        lat: item.lat,
                        lon: item.lon,
                        countryCode: item.countryCode,
                      })
                    }
                    className="min-w-0 text-left"
                  >
                    <div className="truncate text-xs font-semibold text-[#1c1b18] hover:underline dark:text-[#f2efe9]">
                      {item.displayName}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#666158] tabular-nums dark:text-[#b9b2a6]">
                      Alert &gt; {item.alertThresholdAqi} AQI · Last:{' '}
                      <span className={breached ? 'font-bold text-[#b86b35]' : ''}>
                        {item.lastUsAqi ?? '—'} {breached ? '(ALERT TRIGGERED)' : ''}
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name} from watchlist`}
                    onClick={() => void removeFromWatchlist(item.id)}
                    className="rounded-lg p-1.5 text-[#8a8377] hover:text-[#b94a3e]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Citizen Tree-Survival Tracker */}
      <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
        <div className="mb-4 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29]">
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            Citizen Tree-Survival Tracker
          </h3>
          <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
            Log native plantings at {report.location.name} and audit 1–3 year survival rates
          </p>
        </div>

        <form onSubmit={handleLogSubmit} className="grid gap-2.5 rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3.5 dark:border-[#332f29] dark:bg-[#27241f] sm:grid-cols-2">
          <input
            type="text"
            required
            aria-label="Tree species planted"
            value={speciesName}
            onChange={(e) => setSpeciesName(e.target.value)}
            placeholder="Species (e.g., Neem)"
            className="rounded-lg border border-[#e3dfd4] bg-white px-2.5 py-1.5 text-xs dark:border-[#332f29] dark:bg-[#1d1b18]"
          />
          <input
            type="number"
            required
            min={1}
            max={5000000}
            aria-label="Number of trees planted"
            value={treeCount}
            onChange={(e) => setTreeCount(Number(e.target.value))}
            className="rounded-lg border border-[#e3dfd4] bg-white px-2.5 py-1.5 font-mono text-xs dark:border-[#332f29] dark:bg-[#1d1b18]"
          />
          <input
            type="text"
            required
            aria-label="Planted by group"
            value={plantedBy}
            onChange={(e) => setPlantedBy(e.target.value)}
            placeholder="School / NGO / Group"
            className="rounded-lg border border-[#e3dfd4] bg-white px-2.5 py-1.5 text-xs dark:border-[#332f29] dark:bg-[#1d1b18]"
          />
          <input
            type="text"
            aria-label="Planting notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Irrigation / street notes (optional)"
            className="rounded-lg border border-[#e3dfd4] bg-white px-2.5 py-1.5 text-xs dark:border-[#332f29] dark:bg-[#1d1b18]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#2b6a53] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#225442] dark:bg-[#5ca98b] dark:text-[#141311] sm:col-span-2"
          >
            <Sprout className="h-3.5 w-3.5" />
            Log Planting at Current Pin
          </button>
        </form>

        <div className="mt-4 divide-y divide-[#ece8de] dark:divide-[#2c2823]">
          {treePlantings.length === 0 ? (
            <p className="py-4 text-xs text-[#8a8377]">
              No community plantings logged yet. Add a planting record to track survival on the map.
            </p>
          ) : (
            treePlantings.map((log) => (
              <div key={log.id} className="py-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                    {log.treeCount.toLocaleString()} × {log.speciesName}
                  </span>
                  <span className="font-mono font-semibold text-[#2b6a53] tabular-nums dark:text-[#7ec4a7]">
                    {log.survivalPercent}% alive
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-[#666158] dark:text-[#b9b2a6]">
                  {log.locationName} · By {log.plantedBy}
                  {log.notes ? ` · ${log.notes}` : ''}
                </div>
                <input
                  type="range"
                  aria-label={`Update survival rate for ${log.speciesName}`}
                  min={0}
                  max={100}
                  step={5}
                  value={log.survivalPercent}
                  onChange={(e) => void updateTreeSurvival(log.id, Number(e.target.value))}
                  className="mt-1.5 h-1 w-full cursor-pointer"
                />
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
