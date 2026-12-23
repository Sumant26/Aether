'use client';

import { useEffect } from 'react';
import {
  ArrowLeftRight,
  Bell,
  Building2,
  Globe,
  Loader2,
  Moon,
  Route,
  Sparkles,
  Sun,
  Trees,
  TrendingUp,
} from 'lucide-react';
import { ActionPlaybookPanel } from '@/components/ActionPlaybookPanel';
import { AirQualityMap } from '@/components/AirQualityMap';
import { AqiHeaderCard } from '@/components/AqiHeaderCard';
import { AqiTrendsChart } from '@/components/AqiTrendsChart';
import { CityComparisonPanel } from '@/components/CityComparisonPanel';
import { CleanRoutePanel } from '@/components/CleanRoutePanel';
import { CommunityAndWatchlistPanel } from '@/components/CommunityAndWatchlistPanel';
import { ExportReportButton } from '@/components/ExportReportButton';
import { Forecast48hAndHepaPanel } from '@/components/Forecast48hAndHepaPanel';
import { LocalLocationsAqiPanel } from '@/components/LocalLocationsAqiPanel';
import { PeerCitiesTurnaroundPanel } from '@/components/PeerCitiesTurnaroundPanel';
import { PolicyAndCompaniesPanel } from '@/components/PolicyAndCompaniesPanel';
import { SearchLocationBar } from '@/components/SearchLocationBar';
import { SourceAttributionPanel } from '@/components/SourceAttributionPanel';
import { TargetAqiPlanner } from '@/components/TargetAqiPlanner';
import { TreeIntelligencePanel } from '@/components/TreeIntelligencePanel';
import { WhatIfSimulator } from '@/components/WhatIfSimulator';
import { LANGUAGES, type LanguageCode } from '@/lib/i18n/translations';
import { DEFAULT_LOCATION, useAetherStore, type DashboardTab } from '@/store/useAetherStore';

export default function HomePage() {
  const {
    theme,
    toggleTheme,
    language,
    setLanguage,
    report,
    loading,
    enrichmentLoading,
    error,
    activeTab,
    setActiveTab,
    analyzeCoordinates,
    loadWatchlist,
    loadTreePlantings,
  } = useAetherStore();

  const t = LANGUAGES[language];

  const tabs: Array<{ id: DashboardTab; label: string; icon: typeof TrendingUp }> = [
    { id: 'overview', label: t.tabs.overview, icon: TrendingUp },
    { id: 'trees', label: t.tabs.trees, icon: Trees },
    { id: 'actions', label: t.tabs.actions, icon: Sparkles },
    { id: 'policies', label: t.tabs.policies, icon: Building2 },
    { id: 'routes', label: t.tabs.routes, icon: Route },
    { id: 'compare', label: t.tabs.compare, icon: ArrowLeftRight },
    { id: 'community', label: t.tabs.community, icon: Bell },
  ];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    if (!report && !loading) {
      void analyzeCoordinates(DEFAULT_LOCATION);
    }
    void loadWatchlist();
    void loadTreePlantings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      dir={t.dir}
      className="min-h-screen bg-[#f6f4ee] text-[#1c1b18] transition-colors duration-200 dark:bg-[#141311] dark:text-[#f2efe9] lg:flex lg:h-screen lg:flex-col lg:overflow-hidden print:block print:h-auto print:overflow-visible"
    >
      <header className="sticky top-0 z-40 shrink-0 border-b border-[#e3dfd4] bg-[#f6f4ee]/95 backdrop-blur-md dark:border-[#332f29] dark:bg-[#141311]/95 print:static">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-baseline gap-3">
            <h1 className="font-editorial text-xl tracking-tight text-[#1c1b18] dark:text-[#f2efe9] sm:text-2xl">
              Aether
            </h1>
            <span className="hidden text-xs text-[#666158] dark:text-[#b9b2a6] sm:inline">
              {t.subtitle}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(loading || enrichmentLoading) && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e3dfd4] bg-white px-3 py-1 text-xs text-[#5f5a52] dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#b9b2a6]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2b6a53] dark:text-[#5ca98b]" />
                {loading ? t.updatingAirshed : t.enrichingDetails}
              </span>
            )}

            {/* Multi-Language Selector */}
            <label className="inline-flex items-center gap-1 rounded-full border border-[#e3dfd4] bg-white px-2.5 py-1 text-xs text-[#1c1b18] shadow-[0_1px_2px_rgba(28,27,24,0.04)] dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#f2efe9] print:hidden">
              <Globe className="h-3.5 w-3.5 text-[#5f5a52] dark:text-[#b9b2a6]" />
              <select
                aria-label="Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="bg-transparent text-xs font-medium focus:outline-none"
              >
                {Object.values(LANGUAGES).map((lang) => (
                  <option
                    key={lang.code}
                    value={lang.code}
                    className="bg-white text-[#1c1b18] dark:bg-[#1d1b18] dark:text-[#f2efe9]"
                  >
                    {lang.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e3dfd4] bg-white px-3 py-1.5 text-xs font-medium text-[#1c1b18] shadow-[0_1px_2px_rgba(28,27,24,0.04)] transition hover:border-[#2b6a53]/50 dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#f2efe9] dark:hover:border-[#5ca98b]/50 print:hidden"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#e6b566]" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#5f5a52]" />
                  <span>Dark</span>
                </>
              )}
            </button>

            {report && <ExportReportButton report={report} />}
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row print:block">
        <div className="px-4 pt-4 sm:px-6 lg:h-full lg:w-[44%] lg:p-0 xl:w-[46%] print:hidden">
          <AirQualityMap />
        </div>

        <main className="flex-1 space-y-5 px-4 py-5 sm:px-6 lg:h-full lg:overflow-y-auto lg:px-8 lg:py-6 print:overflow-visible">
          <div className="print:hidden">
            <SearchLocationBar />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#b94a3e]/30 bg-[#fdf3f2] px-4 py-3 text-sm text-[#8d2d23] dark:border-[#e07a6e]/30 dark:bg-[#2b1a18] dark:text-[#f4b0a8]"
            >
              {error}
            </div>
          )}

          {report ? (
            <>
              <AqiHeaderCard report={report} />

              <nav
                aria-label="Analysis sections"
                className="flex gap-5 overflow-x-auto border-b border-[#e3dfd4] dark:border-[#332f29] print:hidden"
              >
                {tabs.map((tab) => {
                  const active = activeTab === tab.id;
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition sm:text-sm ${
                        active
                          ? 'border-[#2b6a53] text-[#1c1b18] dark:border-[#5ca98b] dark:text-[#f2efe9]'
                          : 'border-transparent text-[#8a8377] hover:text-[#1c1b18] dark:text-[#8b8478] dark:hover:text-[#f2efe9]'
                      }`}
                    >
                      <Icon
                        className={`h-3.5 w-3.5 ${
                          active ? 'text-[#2b6a53] dark:text-[#5ca98b]' : 'opacity-70'
                        }`}
                      />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div key={activeTab} className="animate-aether-enter">
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    <AqiTrendsChart report={report} />
                    {report.forecast48h && <Forecast48hAndHepaPanel report={report} />}
                    <LocalLocationsAqiPanel report={report} />
                    <TargetAqiPlanner report={report} />
                    <div className="grid gap-6 xl:grid-cols-12">
                      <div className="xl:col-span-6">
                        <WhatIfSimulator report={report} />
                      </div>
                      <div className="xl:col-span-6">
                        <SourceAttributionPanel report={report} />
                      </div>
                    </div>
                    <PeerCitiesTurnaroundPanel report={report} />
                  </div>
                )}

                {activeTab === 'trees' && <TreeIntelligencePanel report={report} />}
                {activeTab === 'actions' && <ActionPlaybookPanel report={report} />}
                {activeTab === 'policies' && <PolicyAndCompaniesPanel report={report} />}
                {activeTab === 'routes' && <CleanRoutePanel report={report} />}
                {activeTab === 'compare' && <CityComparisonPanel report={report} />}
                {activeTab === 'community' && <CommunityAndWatchlistPanel report={report} />}
              </div>

              <footer className="border-t border-[#e3dfd4] pt-4 text-[11px] text-[#8a8377] dark:border-[#332f29] dark:text-[#8b8478]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {report.otherDetails.dataProvenance.aqiSource} ·{' '}
                    {report.otherDetails.dataProvenance.satelliteSource}
                  </span>
                  <span className="font-mono tabular-nums">
                    {report.otherDetails.dataProvenance.cacheHit ? 'Spatial cache' : 'Live analysis'} ·{' '}
                    {new Date(report.otherDetails.dataProvenance.generatedAt).toLocaleTimeString()}
                  </span>
                </div>
              </footer>
            </>
          ) : (
            <div className="space-y-5" aria-busy="true">
              <div className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex-1 space-y-2.5">
                    <div className="h-3 w-44 animate-pulse rounded-full bg-[#efece4] dark:bg-[#27241f]" />
                    <div className="h-8 w-64 animate-pulse rounded-lg bg-[#efece4] dark:bg-[#27241f]" />
                    <div className="h-4 w-full max-w-md animate-pulse rounded-full bg-[#efece4] dark:bg-[#27241f]" />
                  </div>
                  <div className="h-20 w-44 animate-pulse rounded-2xl bg-[#faf8f4] dark:bg-[#27241f]" />
                </div>
                <div className="mt-5 h-2 w-full animate-pulse rounded-full bg-[#efece4] dark:bg-[#27241f]" />
                <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-14 animate-pulse rounded-xl bg-[#faf8f4] dark:bg-[#27241f]"
                    />
                  ))}
                </div>
              </div>
              <div className="flex h-56 flex-col items-center justify-center rounded-2xl border border-[#e3dfd4] bg-white text-sm text-[#5f5a52] dark:border-[#332f29] dark:bg-[#1d1b18] dark:text-[#b9b2a6]">
                <div className="flex items-center">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#2b6a53] dark:text-[#5ca98b]" />
                  Gathering atmospheric &amp; ecological intelligence...
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
