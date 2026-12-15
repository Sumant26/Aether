'use client';

import { Download, Printer } from 'lucide-react';
import type { LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

export function buildMarkdownReport(report: LocationAnalysisReport): string {
  const { location, currentAqi, treeIntelligence, actionPlaybook, otherDetails } = report;
  return [
    `# Aether Air Quality & Action Brief — ${location.displayName}`,
    `Generated: ${otherDetails.dataProvenance.generatedAt}`,
    ``,
    `## 1. Current Air Quality`,
    `- **US AQI:** ${currentAqi.usAqi} (${currentAqi.category})`,
    `- **Local Standard (${currentAqi.localScales?.primaryLocalStandardName ?? 'EU EAQI'}):** ${currentAqi.localScales?.primaryLocalValue ?? currentAqi.europeanAqi}`,
    `- **PM2.5:** ${currentAqi.pollutants.pm25} µg/m³ (${currentAqi.whoPm25Ratio}× WHO limit)`,
    `- **Dominant Pollutant:** ${currentAqi.dominantPollutant.toUpperCase()}`,
    `- **Advisory:** ${currentAqi.healthAdvisory}`,
    ``,
    `## 2. Historical & Future Outlook`,
    `- **5-Year Trend:** ${report.historicalTrends.percentChange5Year}% (${report.historicalTrends.trendDirection})`,
    `- **Projected 2030 BAU AQI:** ${report.futureProjection.projected2030BauAqi}`,
    `- **Projected 2035 BAU AQI:** ${report.futureProjection.projected2035BauAqi}`,
    ``,
    `## 3. Existing Trees vs Where to Add More (${treeIntelligence.analysisAreaKm2} km²)`,
    `- **Estimated Existing Trees:** ${treeIntelligence.estimatedTreeCount.toLocaleString()} (${treeIntelligence.canopyCoverPercent}% canopy)`,
    `- **1 Mature Tree Impact:** ${oneTreeText(treeIntelligence.oneTreeImpact)}`,
    `- **Plantable Capacity:** ${treeIntelligence.requirementAnalysis.realisticPlantableCapacityTrees.toLocaleString()} trees (${treeIntelligence.requirementAnalysis.availablePlantableHectares} ha)`,
    `- **Recommended Native Species:** ${treeIntelligence.nativeRecommendedSpecies.map((s) => `${s.commonName} (${s.scientificName})`).join(', ')}`,
    ``,
    `## 4. Keep AQI Permanently Good`,
    ...(actionPlaybook.keepAqiGoodForever ?? []).map((s) => `- **${s.title} (${s.cadence}):** ${s.description}`),
    ``,
    `## 5. Top Recommendations`,
    ...actionPlaybook.topRecommendations.map((r, i) => `${i + 1}. ${r}`),
    ``,
    `## 6. Sources & Provenance`,
    `- AQI: ${otherDetails.dataProvenance.aqiSource}`,
    `- Biodiversity: ${otherDetails.dataProvenance.biodiversitySource}`,
    `- Spatial: ${otherDetails.dataProvenance.spatialSource}`,
  ].join('\n');
}

function oneTreeText(impact: LocationAnalysisReport['treeIntelligence']['oneTreeImpact']): string {
  return `${impact.pm25RemovedGramsPerYear} g PM2.5/yr, ${impact.gaseousPollutantsGramsPerYear} g O3+NO2+SO2/yr, ${impact.co2SequesteredKgPerYear} kg CO2/yr`;
}

export function ExportReportButton({ report }: Props) {
  function handleDownload() {
    const md = buildMarkdownReport(report);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aether-aqi-${report.location.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex items-center gap-1.5 print:hidden">
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#e3dfd4] bg-white px-3 py-1.5 text-xs font-medium text-[#1c1b18] shadow-[0_1px_2px_rgba(28,27,24,0.04)] transition hover:border-[#2b6a53]/50 hover:text-[#2b6a53] dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#f2efe9] dark:hover:border-[#5ca98b]/50"
      >
        <Printer className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Print / PDF</span>
      </button>
      <button
        type="button"
        onClick={handleDownload}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#e3dfd4] bg-white px-3 py-1.5 text-xs font-medium text-[#1c1b18] shadow-[0_1px_2px_rgba(28,27,24,0.04)] transition hover:border-[#2b6a53]/50 hover:text-[#2b6a53] dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#f2efe9] dark:hover:border-[#5ca98b]/50"
      >
        <Download className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Export .md</span>
      </button>
    </div>
  );
}
