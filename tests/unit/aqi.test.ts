import { describe, expect, it } from 'vitest';
import {
  classifyUsAqi,
  computeCigarettesEquivalent,
  computeInversionRisk,
  computeUsAqiFromPollutants,
  degreesToCardinal,
} from '@/lib/science/aqi';

describe('AQI scientific calculations', () => {
  it('computes accurate US EPA AQI and dominant pollutant for clean air', () => {
    const res = computeUsAqiFromPollutants({
      pm25: 6.5,
      pm10: 15,
      no2: 12,
      so2: 3,
      o3: 45,
      co: 250,
    });
    expect(res.usAqi).toBeGreaterThanOrEqual(30);
    expect(res.usAqi).toBeLessThanOrEqual(50);
    expect(res.dominantPollutant).toBe('pm25');
  });

  it('flags severe PM2.5 pollution above 150 AQI', () => {
    const res = computeUsAqiFromPollutants({
      pm25: 90,
      pm10: 140,
      no2: 40,
      so2: 15,
      o3: 60,
      co: 900,
    });
    expect(res.usAqi).toBeGreaterThan(150);
    expect(classifyUsAqi(res.usAqi).category).toBe('Unhealthy');
  });

  it('classifies all AQI categories properly', () => {
    expect(classifyUsAqi(25).category).toBe('Good');
    expect(classifyUsAqi(75).category).toBe('Moderate');
    expect(classifyUsAqi(125).category).toBe('Unhealthy for Sensitive Groups');
    expect(classifyUsAqi(175).category).toBe('Unhealthy');
    expect(classifyUsAqi(240).category).toBe('Very Unhealthy');
    expect(classifyUsAqi(350).category).toBe('Hazardous');
  });

  it('converts PM2.5 to cigarette-equivalent metric accurately', () => {
    expect(computeCigarettesEquivalent(22)).toBe(1);
    expect(computeCigarettesEquivalent(0)).toBe(0);
    expect(computeCigarettesEquivalent(44)).toBe(2);
  });

  it('converts wind degrees to cardinal directions and inversion risk', () => {
    expect(degreesToCardinal(0)).toBe('N');
    expect(degreesToCardinal(90)).toBe('E');
    expect(degreesToCardinal(225)).toBe('SW');
    expect(computeInversionRisk(4, 600, 80)).toBe('high');
    expect(computeInversionRisk(22, 50, 40)).toBe('low');
  });
});
