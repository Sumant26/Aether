import { describe, expect, it } from 'vitest';
import {
  classifyClimateZone,
  getBiomeSpeciesRecommendations,
} from '@/lib/science/climateAndSpecies';

describe('Climate classification & native species matcher', () => {
  it('classifies tropical, arid, temperate, boreal, and alpine biomes', () => {
    expect(classifyClimateZone(1.3, 28, 1900, 20)).toBe('Tropical Wet');
    expect(classifyClimateZone(25.2, 33, 120, 10)).toBe('Arid / Semi-Arid');
    expect(classifyClimateZone(51.5, 14, 700, 30)).toBe('Temperate Maritime / Continental');
    expect(classifyClimateZone(64.1, 2, 600, 50)).toBe('Boreal / Subarctic');
    expect(classifyClimateZone(27.7, 10, 900, 2800)).toBe('Alpine / Highland');
  });

  it('returns native recommended species and species-to-avoid warnings', () => {
    const res = getBiomeSpeciesRecommendations('Temperate Maritime / Continental', [
      {
        scientificName: 'Tilia cordata',
        commonName: 'Linden',
        nativeStatus: 'native',
        pmCaptureScore: 9,
        droughtTolerance: 'moderate',
        notes: 'Observed locally',
      },
    ]);

    expect(res.recommended.length).toBeGreaterThanOrEqual(3);
    expect(res.recommended[0]!.notes).toContain('Already confirmed nearby');
    expect(res.avoid.length).toBeGreaterThan(0);
  });
});
