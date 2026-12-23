'use client';

import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { GovernmentInitiative, LocationAnalysisReport } from '@/types/aether';

interface Props {
  report: LocationAnalysisReport;
}

export function PolicyAndCompaniesPanel({ report }: Props) {
  const [scopeFilter, setScopeFilter] = useState<'all' | GovernmentInitiative['scope']>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | GovernmentInitiative['status']>('all');
  const [sectorFilter, setSectorFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const sectors = Array.from(
    new Set(report.privateInitiatives.map((p) => p.sector))
  ).sort();

  const q = searchTerm.trim().toLowerCase();

  const filteredPolicies = report.governmentInitiatives.filter((pol) => {
    if (scopeFilter !== 'all' && pol.scope !== scopeFilter) return false;
    if (statusFilter !== 'all' && pol.status !== statusFilter) return false;
    if (
      q &&
      !pol.title.toLowerCase().includes(q) &&
      !pol.summary.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const filteredCompanies = report.privateInitiatives.filter((org) => {
    if (sectorFilter !== 'all' && org.sector !== sectorFilter) return false;
    if (
      q &&
      !org.organization.toLowerCase().includes(q) &&
      !org.actionSummary.toLowerCase().includes(q) &&
      !org.sector.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Shared Policy & Organization Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e3dfd4] bg-white px-4 py-3 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18]">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All Scopes' },
              { id: 'city', label: 'City' },
              { id: 'national', label: 'National' },
              { id: 'global-framework', label: 'Global' },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setScopeFilter(s.id)}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                scopeFilter === s.id
                  ? 'border-[#2b6a53] bg-[#eaf2ee] text-[#225442] dark:border-[#5ca98b] dark:bg-[#20342c] dark:text-[#9bd4bc]'
                  : 'border-[#e3dfd4] bg-[#faf8f4] text-[#5f5a52] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]'
              }`}
            >
              {s.label}
            </button>
          ))}
          <select
            aria-label="Filter policy status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | GovernmentInitiative['status'])
            }
            className="rounded-lg border border-[#e3dfd4] bg-[#faf8f4] px-2 py-0.5 text-[11px] text-[#5f5a52] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="enforced">Enforced</option>
            <option value="planned">Planned</option>
          </select>
          <select
            aria-label="Filter company sector"
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="rounded-lg border border-[#e3dfd4] bg-[#faf8f4] px-2 py-0.5 text-[11px] text-[#5f5a52] dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#b9b2a6]"
          >
            <option value="all">All Sectors</option>
            {sectors.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>
        </div>

        <input
          type="text"
          aria-label="Filter policies and companies"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search policies or firms..."
          className="w-full rounded-lg border border-[#e3dfd4] bg-[#faf8f4] px-2.5 py-1 text-xs text-[#1c1b18] placeholder-[#8a8377] focus:border-[#2b6a53] focus:outline-none dark:border-[#332f29] dark:bg-[#27241f] dark:text-[#f2efe9] sm:w-52"
        />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        {/* Government Policies */}
        <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
          <div className="mb-4 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29]">
            <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
              What the Government Is Doing
            </h3>
            <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
              National regulations, municipal clean-air plans &amp; global frameworks
            </p>
          </div>
          <div className="divide-y divide-[#ece8de] dark:divide-[#2c2823]">
            {filteredPolicies.length === 0 ? (
              <p className="py-4 text-xs text-[#8a8377]">
                No government policies match those filters.
              </p>
            ) : (
            filteredPolicies.map((pol) => (
              <div key={pol.title} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1c1b18] dark:text-[#f2efe9] sm:text-sm">
                    {pol.title}
                  </span>
                  <span className="rounded-full bg-[#efece4] px-2.5 py-0.5 text-[10px] font-medium uppercase text-[#5f5a52] dark:bg-[#27241f] dark:text-[#b9b2a6]">
                    {pol.scope} · {pol.status}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
                  {pol.summary}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-[#8a8377]">
                  <span className="font-mono tabular-nums">Verified {pol.verifiedDate}</span>
                  <a
                    href={pol.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#2b6a53] hover:underline dark:text-[#7ec4a7]"
                  >
                    Source <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )))}
          </div>
        </section>

        {/* Private Companies Working + Next Steps */}
        <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
          <div className="mb-4 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29]">
            <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
              Private Companies &amp; What They Are Doing
            </h3>
            <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
              Active climate-tech firms and how they can scale local impact
            </p>
          </div>
          <div className="divide-y divide-[#ece8de] dark:divide-[#2c2823]">
            {filteredCompanies.length === 0 ? (
              <p className="py-4 text-xs text-[#8a8377]">
                No private initiatives match those filters.
              </p>
            ) : (
            filteredCompanies.map((org) => (
              <div key={org.organization} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1c1b18] dark:text-[#f2efe9] sm:text-sm">
                    {org.organization}
                  </span>
                  <span className="rounded-full bg-[#eaf2ee] px-2.5 py-0.5 text-[10px] font-medium uppercase text-[#2b6a53] dark:bg-[#20342c] dark:text-[#9bd4bc]">
                    {org.sector}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
                  <strong className="text-[#1c1b18] dark:text-[#f2efe9]">Current work:</strong>{' '}
                  {org.actionSummary}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
                  <strong className="text-[#b86b35] dark:text-[#e59d6c]">What they can do next:</strong>{' '}
                  {org.whatTheyCanDoNext}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-[#8a8377]">
                  <span className="capitalize">Scope: {org.scope}</span>
                  <a
                    href={org.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#2b6a53] hover:underline dark:text-[#7ec4a7]"
                  >
                    Website <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )))}
          </div>
        </section>
      </div>

      {/* What Any Private Company Can Do */}
      <section className="rounded-2xl border border-[#e3dfd4] bg-white p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)] dark:border-[#332f29] dark:bg-[#1d1b18] sm:p-6">
        <div className="mb-4 border-b border-[#e3dfd4] pb-3 dark:border-[#332f29]">
          <h3 className="font-editorial text-lg text-[#1c1b18] dark:text-[#f2efe9]">
            What Private Companies Can Do in {report.location.name}
          </h3>
          <p className="text-xs text-[#666158] dark:text-[#b9b2a6]">
            High-leverage corporate actions across logistics, real estate, construction, and CSR
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {(report.corporateOpportunities ?? []).map((opp) => (
            <div
              key={opp.title}
              className="rounded-xl border border-[#e3dfd4] bg-[#faf8f4] p-4 dark:border-[#332f29] dark:bg-[#27241f]"
            >
              <div className="text-xs font-semibold text-[#1c1b18] dark:text-[#f2efe9]">
                {opp.title}
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[#2b6a53] dark:text-[#7ec4a7]">
                {opp.sector}
              </div>
              <p className="mt-1.5 text-xs text-[#5f5a52] dark:text-[#b9b2a6]">
                <strong>Impact:</strong> {opp.impact}
              </p>
              <p className="mt-1 text-xs text-[#5f5a52] dark:text-[#b9b2a6]">
                <strong>How:</strong> {opp.howToImplement}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
