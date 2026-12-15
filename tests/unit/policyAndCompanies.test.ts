import { describe, expect, it } from 'vitest';
import { getPolicyAndCompanyInitiatives } from '@/lib/providers/policyAndCompanies';

describe('Government policy & private company registry', () => {
  it('returns national policies, companies, next actions, and corporate opportunities', () => {
    const india = getPolicyAndCompanyInitiatives({
      countryCode: 'IN',
      countryName: 'India',
      cityName: 'New Delhi',
    });
    expect(india.governmentInitiatives.some((g) => g.title.includes('NCAP'))).toBe(true);
    expect(india.privateInitiatives.some((p) => p.organization.includes('Chakr'))).toBe(true);
    expect(india.privateInitiatives[0]!.whatTheyCanDoNext.length).toBeGreaterThan(10);
    expect(india.corporateOpportunities.length).toBeGreaterThanOrEqual(4);

    const singapore = getPolicyAndCompanyInitiatives({
      countryCode: 'SG',
      countryName: 'Singapore',
      cityName: 'Singapore',
    });
    expect(singapore.governmentInitiatives.some((g) => g.title.includes('Green Plan'))).toBe(true);
  });

  it('falls back cleanly to national/global frameworks for unmapped country codes', () => {
    const other = getPolicyAndCompanyInitiatives({
      countryCode: 'ZZ',
      countryName: 'Freedonia',
      cityName: 'Testville',
    });
    expect(other.governmentInitiatives.length).toBeGreaterThanOrEqual(4);
    expect(other.privateInitiatives.length).toBeGreaterThanOrEqual(3);
    expect(other.corporateOpportunities.length).toBeGreaterThanOrEqual(4);
  });
});
