import { describe, expect, it } from 'vitest';
import { matchPeerCitiesForBetterAqi } from '@/lib/science/peerCityCaseStudies';

describe('Peer City AQI Turnaround Case Studies', () => {
  it('matches severe PM2.5 cities for high-AQI PM2.5 locations without repeating current city', () => {
    const matches = matchPeerCitiesForBetterAqi({
      currentUsAqi: 180,
      dominantPollutant: 'pm25',
      locationName: 'New Delhi',
      countryCode: 'IN',
    });

    expect(matches.length).toBeGreaterThanOrEqual(3);
    expect(matches.some((m) => m.study.city === 'Beijing')).toBe(true);
    expect(matches.every((m) => m.study.actionsTaken.length >= 3)).toBe(true);
    expect(matches[0]!.lessonForLocation).toContain('New Delhi');
  });

  it('excludes the currently selected city from its own peer recommendations', () => {
    const matches = matchPeerCitiesForBetterAqi({
      currentUsAqi: 85,
      dominantPollutant: 'no2',
      locationName: 'London',
      countryCode: 'GB',
    });

    expect(matches.every((m) => m.study.city !== 'London')).toBe(true);
    expect(matches.some((m) => m.study.city === 'Paris')).toBe(true);
  });
});
