'use client';

import { useState } from 'react';
import { MapPin, Sprout } from 'lucide-react';
import { getZonePlantingPrescription } from '@/lib/geo/plantingGuide';
import { useAetherStore } from '@/store/useAetherStore';
import type { LocationAnalysisReport, PlantingZoneFeature } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

export function TreeIntelligencePanel({ report }: Props) {
  const { selectedZoneId, setSelectedZoneId } = useAetherStore();
  const [zoneTypeFilter, setZoneTypeFilter] = useState<'all' | PlantingZoneFeature['zoneType']>('all');
  const [droughtFilter, setDroughtFilter] = useState<'all' | 'high' | 'moderate' | 'low'>('all');
  const [highCaptureOnly, setHighCaptureOnly] = useState(false);
  const [lowVocOnly, setLowVocOnly] = useState(false);

  const { treeIntelligence, actionPlaybook } = report;
  const { oneTreeImpact, requirementAnalysis } = treeIntelligence;

  const filteredZones = (actionPlaybook.whereToDoIt.zones ?? []).filter(
    (z) => zoneTypeFilter === 'all' || z.zoneType === zoneTypeFilter
  );

  const filteredSpecies = treeIntelligence.nativeRecommendedSpecies.filter((sp) => {
    if (droughtFilter !== 'all' && sp.droughtTolerance !== droughtFilter) return false;
    if (highCaptureOnly && sp.pmCaptureScore < 8) return false;
    if (lowVocOnly && Boolean(sp.vocWarning)) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Hairline Telemetry Summary */}
      <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#8a8377]">
              Existing Trees (Est.)
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
              {treeIntelligence.estimatedTreeCount.toLocaleString()}
            </div>
            <div className="mt-0.5 text-xs text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
              {treeIntelligence.canopyCoverPercent}% canopy over {treeIntelligence.analysisAreaKm2} km²
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#8a8377]">
              1 Mature Tree / Year
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#2b6a53] tabular-nums dark:text-[#7ec4a7]">
              {oneTreeImpact.pm25RemovedGramsPerYear} g PM2.5
            </div>
            <div className="mt-0.5 text-xs text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
              +{oneTreeImpact.gaseousPollutantsGramsPerYear} g gases · {oneTreeImpact.co2SequesteredKgPerYear} kg CO₂
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#8a8377]">
              Where We Can Add More
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
              +{requirementAnalysis.realisticPlantableCapacityTrees.toLocaleString()}
            </div>
            <div className="mt-0.5 text-xs text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
              Across {requirementAnalysis.availablePlantableHectares.toLocaleString()} ha open land
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#8a8377]">
              Full Load Offset Math
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#b86b35] tabular-nums dark:text-[#e59d6c]">
              {(requirementAnalysis.theoreticalTreesToOffsetLocalAnnualPm25Load / 1_000_000).toFixed(2)}M
            </div>
            <div className="mt-0.5 text-xs text-[#5f5a52] dark:text-[#b9b2a6]">
              Survivability risk:{' '}
              <span className="capitalize font-medium text-[#1c1b18] dark:text-[#f2efe9]">
                {requirementAnalysis.survivabilityRisk}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-[#2b6a53]/20 bg-[#eaf2ee]/70 p-4 text-xs leading-relaxed text-[#225442] dark:border-[#5ca98b]/25 dark:bg-[#20342c]/70 dark:text-[#c7e9d8] sm:text-sm">
          <strong>Ecological Reality Check: </strong>
          {requirementAnalysis.treeVsSourceGapExplanation}{' '}
          <span className="opacity-85">
            (Maturity timeline: ~{oneTreeImpact.maturityYearsRequired} years for full canopy filtration.)
          </span>
        </div>

        {treeIntelligence.satelliteSummary && (
          <div className="mt-4 grid gap-3 border-t border-[#e3dfd4] pt-4 text-xs dark:border-[#332f29] sm:grid-cols-4">
            <div>
              <div className="text-[11px] text-[#8a8377]">Satellite / Canopy Source</div>
              <div className="mt-0.5 font-medium text-[#1c1b18] dark:text-[#f2efe9]">
                {treeIntelligence.satelliteSummary.provider}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#8a8377]">Mean NDVI Signal</div>
              <div className="mt-0.5 font-mono font-semibold text-[#2b6a53] tabular-nums dark:text-[#7ec4a7]">
                {treeIntelligence.satelliteSummary.ndviMean}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#8a8377]">Land Cover Split</div>
              <div className="mt-0.5 font-mono tabular-nums text-[#5f5a52] dark:text-[#b9b2a6]">
                Veg {treeIntelligence.satelliteSummary.vegetationCoverPercent}% · Built{' '}
                {treeIntelligence.satelliteSummary.builtUpPercent}% · Open{' '}
                {treeIntelligence.satelliteSummary.bareLandPercent}%
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#8a8377]">Priority Civic Sites Nearby</div>
              <div className="mt-0.5 font-mono font-semibold text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
                {(report.vulnerableSites ?? []).length} schools / hospitals mapped
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Actual Tree Imagery from This Location */}
      {(treeIntelligence.localTreePhotos ?? []).length > 0 && (
        <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
          <div className="mb-4 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29]">
            <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
              Actual Tree &amp; Flora Photos from {report.location.name}
            </h3>
            <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
              Geotagged observations and native species photography from {report.otherDetails.dataProvenance.biodiversitySource}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(treeIntelligence.localTreePhotos ?? []).map((photo) => (
              <figure
                key={photo.id}
                className="overflow-hidden rounded-xl border border-[#e3dfd4] bg-[#faf8f4] dark:border-[#332f29] dark:bg-[#27241f]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.imageUrl}
                  alt={`${photo.commonName} (${photo.scientificName})`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-40 w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <figcaption className="p-3">
                  <div className="text-xs font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                    {photo.commonName}
                  </div>
                  <div className="text-[11px] italic text-[#8a8377]">{photo.scientificName}</div>
                  <p className="mt-1 text-[11px] text-[#5f5a52] dark:text-[#b9b2a6]">
                    {photo.caption}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Satellite Imagery of Existing Canopy vs Where To Add More */}
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            Where Existing Trees Are (Aerial Imagery)
          </h3>
          <p className="mt-0.5 text-xs text-[#666158] dark:text-[#b9b2a6]">
            Live overhead satellite snapshots of existing green canopies to protect.
          </p>
          <div className="mt-4 space-y-3">
            {(treeIntelligence.existingTreeZones ?? []).map((zone) => (
              <div
                key={zone.id}
                className="overflow-hidden rounded-xl border border-[#e3dfd4] bg-[#faf8f4] dark:border-[#332f29] dark:bg-[#27241f]"
              >
                {zone.satelliteSnapshotUrl && (
                  <div className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={zone.satelliteSnapshotUrl}
                      alt={`Satellite aerial view of ${zone.label}`}
                      loading="lazy"
                      className="h-32 w-full object-cover"
                    />
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-[#2b6a53]/90 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                      Existing Canopy
                    </span>
                  </div>
                )}
                <div className="p-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                      {zone.label}
                    </span>
                    <span className="rounded-full bg-[#eaf2ee] px-2 py-0.5 font-mono text-[11px] font-medium text-[#2b6a53] tabular-nums dark:bg-[#20342c] dark:text-[#9bd4bc]">
                      ~{zone.estimatedTrees.toLocaleString()} trees
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-[#8a8377] tabular-nums">
                    {zone.areaHectares} ha ·{' '}
                    {zone.source === 'osm-park-forest'
                      ? 'OpenStreetMap park/wood'
                      : 'Biome canopy sector'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            All Locations for Trees &amp; Gardens (Click to Focus Map)
          </h3>
          <p className="mt-0.5 text-xs text-[#666158] dark:text-[#b9b2a6]">
            {filteredZones.length} mapped corridors, community gardens, and buffers for {report.location.name}.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All Zones' },
                { id: 'roadside-buffer', label: 'Roadside' },
                { id: 'community-garden', label: 'Gardens' },
                { id: 'industrial-belt', label: 'Industrial' },
                { id: 'school-hospital-shield', label: 'Schools/Hospitals' },
                { id: 'urban-heat-park', label: 'Heat Parks' },
                { id: 'peri-urban-greenbelt', label: 'Peri-Urban' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setZoneTypeFilter(f.id)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                  zoneTypeFilter === f.id
                    ? 'border-[#b86b35] bg-[#fdf5ee] text-[#9a5223] dark:border-[#d98752] dark:bg-[#332319] dark:text-[#f0b48a]'
                    : 'border-[#e3dfd4] bg-[#faf8f4] text-[#5f5a52] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="mt-3 space-y-3">
            {filteredZones.map((zone) => {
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
                  className={`w-full overflow-hidden rounded-xl border text-left transition ${
                    active
                      ? 'border-[#b86b35] bg-[#fdf7f3] dark:border-[#d98752] dark:bg-[#332319]'
                      : 'border-[#e3dfd4] bg-[#faf8f4] hover:border-[#b86b35]/50 dark:border-[#332f29] dark:bg-[#27241f] dark:hover:border-[#d98752]/50'
                  }`}
                >
                  {zone.satelliteSnapshotUrl && (
                    <div className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={zone.satelliteSnapshotUrl}
                        alt={`Satellite aerial view of ${zone.label}`}
                        loading="lazy"
                        className="h-32 w-full object-cover"
                      />
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-[#b86b35]/90 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                        Priority {zone.priorityScore}/100 · Add Trees Here
                      </span>
                    </div>
                  )}
                  <div className="p-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                        {zone.label}
                      </span>
                      <span className="shrink-0 rounded-full bg-[#fdf5ee] px-2 py-0.5 font-mono text-[11px] font-medium text-[#b86b35] tabular-nums dark:bg-[#332319] dark:text-[#f0b48a]">
                        +{zone.estimatedTrees.toLocaleString()} trees
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-[#5f5a52] dark:text-[#b9b2a6]">
                      <strong className="text-[#1c1b18] dark:text-[#f2efe9]">Trees to plant:</strong>{' '}
                      {(zone.recommendedTrees ?? []).join(', ')} ·{' '}
                      <span className="font-mono tabular-nums">{zone.areaHectares} ha</span>
                    </div>
                    <div className="mt-1.5 rounded-lg bg-white/80 px-2.5 py-1.5 text-[11px] text-[#5f5a52] dark:bg-[#1d1b18]/80 dark:text-[#b9b2a6]">
                      <div>
                        <strong className="text-[#2b6a53] dark:text-[#7ec4a7]">How:</strong>{' '}
                        {rx.methodTitle} — {rx.spacing}
                      </div>
                      {rx.centerLat != null && rx.centerLon != null && (
                        <div className="mt-0.5 flex items-center gap-1 font-mono text-[10px] text-[#8a8377] tabular-nums">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span>
                            Location: {rx.centerLat.toFixed(4)}°, {rx.centerLon.toFixed(4)}°
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Step-by-Step Planting Blueprint & Vulnerable Civic Priority Sites */}
      <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
        <div className="mb-4 flex items-center gap-2 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29]">
          <Sprout className="h-4 w-4 text-[#2b6a53] dark:text-[#5ca98b]" />
          <div>
            <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
              How Trees Should Be Planted in {report.location.name}
            </h3>
            <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
              Execution phases, spacing design, and 36-month survival care for {report.otherDetails.climateZone}
            </p>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <ol className="space-y-2.5 text-xs leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
            {actionPlaybook.howToDoIt.map((step, idx) => (
              <li
                key={idx}
                className="rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3 dark:border-[#332f29] dark:bg-[#27241f]"
              >
                {step}
              </li>
            ))}
          </ol>

          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
              Priority School &amp; Hospital Buffer Locations ({(report.vulnerableSites ?? []).length})
            </div>
            {(report.vulnerableSites ?? []).length > 0 ? (
              <div className="space-y-2">
                {(report.vulnerableSites ?? []).slice(0, 6).map((site) => (
                  <div
                    key={site.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-3 text-xs dark:border-[#332f29] dark:bg-[#27241f]"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                        {site.name}{' '}
                        <span className="font-normal capitalize text-[#8a8377]">({site.kind})</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#5f5a52] dark:text-[#b9b2a6]">
                        {site.priorityNote}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-[#8a8377] tabular-nums">
                      {site.lat.toFixed(3)}°, {site.lon.toFixed(3)}°
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-[#e3dfd4] p-3 text-xs text-[#8a8377] dark:border-[#332f29]">
                Zoom in or select a dense urban neighborhood to map nearby schools and clinics for vegetative shielding.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* What Trees Should Be Added (with Photos) + Observed + Avoid */}
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            What Trees Should Be Added ({report.otherDetails.climateZone})
          </h3>
          <p className="mt-0.5 text-xs text-[#666158] dark:text-[#b9b2a6]">
            Native species selected for particulate capture, survival, and low ozone-forming VOCs.
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All Drought' },
                { id: 'high', label: 'High Drought' },
                { id: 'moderate', label: 'Moderate' },
                { id: 'low', label: 'Low' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDroughtFilter(d.id)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                  droughtFilter === d.id
                    ? 'border-[#2b6a53] bg-[#eaf2ee] text-[#225442] dark:border-[#5ca98b] dark:bg-[#20342c] dark:text-[#9bd4bc]'
                    : 'border-[#e3dfd4] bg-[#faf8f4] text-[#5f5a52] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]'
                }`}
              >
                {d.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setHighCaptureOnly((v) => !v)}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                highCaptureOnly
                  ? 'border-[#2b6a53] bg-[#eaf2ee] text-[#225442] dark:border-[#5ca98b] dark:bg-[#20342c] dark:text-[#9bd4bc]'
                  : 'border-[#e3dfd4] bg-[#faf8f4] text-[#5f5a52] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]'
              }`}
            >
              Capture 8+
            </button>
            <button
              type="button"
              onClick={() => setLowVocOnly((v) => !v)}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                lowVocOnly
                  ? 'border-[#2b6a53] bg-[#eaf2ee] text-[#225442] dark:border-[#5ca98b] dark:bg-[#20342c] dark:text-[#9bd4bc]'
                  : 'border-[#e3dfd4] bg-[#faf8f4] text-[#5f5a52] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]'
              }`}
            >
              Low-VOC Only
            </button>
          </div>

          <div className="mt-4 divide-y divide-[#ece8de] dark:divide-[#2c2823]">
            {filteredSpecies.length === 0 ? (
              <p className="py-4 text-xs text-[#8a8377]">
                No species match those filters. Try relaxing drought or VOC constraints.
              </p>
            ) : (
            filteredSpecies.map((sp) => (
              <div key={sp.scientificName} className="flex gap-3 py-3.5 first:pt-0 last:pb-0">
                {sp.imageUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={sp.imageUrl}
                    alt={`${sp.commonName} (${sp.scientificName})`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-16 w-16 shrink-0 rounded-xl border border-[#e3dfd4] object-cover dark:border-[#332f29]"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                        {sp.commonName}
                      </span>{' '}
                      <span className="text-xs italic text-[#8a8377]">({sp.scientificName})</span>
                    </div>
                    <span className="rounded-full bg-[#eaf2ee] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#2b6a53] tabular-nums dark:bg-[#20342c] dark:text-[#9bd4bc]">
                      Capture {sp.pmCaptureScore}/10
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
                    {sp.notes}
                  </p>
                  {sp.vocWarning && (
                    <p className="mt-1 text-[11px] text-[#b86b35] dark:text-[#e59d6c]">
                      Note: {sp.vocWarning}
                    </p>
                  )}
                </div>
              </div>
            )))}
          </div>
        </section>

        <div className="space-y-5">
          <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
            <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
              Flora Observed Nearby
            </h3>
            <p className="mt-0.5 text-xs text-[#8a8377]">
              {report.otherDetails.dataProvenance.biodiversitySource}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {treeIntelligence.observedSpecies.map((sp) => (
                <div
                  key={sp.scientificName}
                  className="rounded-xl border border-[#e3dfd4] bg-[#faf8f4] px-3 py-1.5 text-xs dark:border-[#332f29] dark:bg-[#27241f]"
                >
                  <div className="font-medium italic text-[#1c1b18] dark:text-[#f2efe9]">
                    {sp.scientificName}
                  </div>
                  <div className="text-[10px] text-[#666158] dark:text-[#b9b2a6]">
                    {sp.commonName}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#e6d5d2] bg-[#fdf7f6] p-5 dark:border-[#4b2d29] dark:bg-[#261917] sm:p-6">
            <h3 className="font-editorial text-lg text-[#7d2e24] dark:text-[#f0a59c]">
              Species to Avoid
            </h3>
            <div className="mt-3 space-y-2.5">
              {treeIntelligence.speciesToAvoid.map((item) => (
                <div key={item.name} className="text-xs">
                  <div className="font-semibold text-[#8d2d23] dark:text-[#f4b7b0]">
                    {item.name}
                  </div>
                  <div className="mt-0.5 leading-relaxed text-[#6b3b34] dark:text-[#d8a19a]">
                    {item.reason}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
