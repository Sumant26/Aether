'use client';

import type { LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

export function TreeIntelligencePanel({ report }: Props) {
  const { treeIntelligence, actionPlaybook } = report;
  const { oneTreeImpact, requirementAnalysis } = treeIntelligence;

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
            Places Where We Should Add Trees (Aerial View)
          </h3>
          <p className="mt-0.5 text-xs text-[#666158] dark:text-[#b9b2a6]">
            Overhead satellite snapshots of priority expansion corridors &amp; species to add.
          </p>
          <div className="mt-4 space-y-3">
            {(actionPlaybook.whereToDoIt.zones ?? []).map((zone) => (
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
                    <span className="rounded-full bg-[#fdf5ee] px-2 py-0.5 font-mono text-[11px] font-medium text-[#b86b35] tabular-nums dark:bg-[#332319] dark:text-[#f0b48a]">
                      +{zone.estimatedTrees.toLocaleString()} trees
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#5f5a52] dark:text-[#b9b2a6]">
                    <strong className="text-[#1c1b18] dark:text-[#f2efe9]">Plant:</strong>{' '}
                    {(zone.recommendedTrees ?? []).join(', ')} ·{' '}
                    <span className="font-mono tabular-nums">{zone.areaHectares} ha</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* What Trees Should Be Added (with Photos) + Observed + Avoid */}
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            What Trees Should Be Added ({report.otherDetails.climateZone})
          </h3>
          <p className="mt-0.5 text-xs text-[#666158] dark:text-[#b9b2a6]">
            Native species selected for particulate capture, survival, and low ozone-forming VOCs.
          </p>

          <div className="mt-4 divide-y divide-[#ece8de] dark:divide-[#2c2823]">
            {treeIntelligence.nativeRecommendedSpecies.map((sp) => (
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
            ))}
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
