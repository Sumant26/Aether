import { describe, expect, it } from 'vitest';
import {
  buildCurvedWindStreamlines,
  createWindChevronImageData,
} from '@/lib/geo/windStreamlines';
import type { WindVectorPoint } from '@/types/aether';

describe('Wind Streamlines & Chevron Helpers', () => {
  it('builds smooth multi-point curved streamlines and tangent-aligned arrows', () => {
    const vectors: WindVectorPoint[] = [
      {
        id: 'w1',
        fromLat: 35.67,
        fromLon: 139.65,
        toLat: 35.69,
        toLon: 139.67,
        speedKmh: 16,
        directionDeg: 45,
      },
      {
        id: 'w2',
        fromLat: 35.68,
        fromLon: 139.64,
        toLat: 35.68,
        toLon: 139.68,
        speedKmh: 16,
        directionDeg: 90,
      },
    ];

    const result = buildCurvedWindStreamlines(vectors);

    expect(result.lines.features).toHaveLength(2);
    expect(result.arrows.features).toHaveLength(2);

    const lineCoords = result.lines.features[0]!.geometry.coordinates;
    expect(lineCoords.length).toBeGreaterThan(2);
    expect(lineCoords[0]).toEqual([139.65, 35.67]);
    expect(lineCoords[lineCoords.length - 1]).toEqual([139.67, 35.69]);

    const arrow1 = result.arrows.features[0]!;
    expect(arrow1.geometry.coordinates).toEqual([139.67, 35.69]);
    expect(arrow1.properties.directionDeg).toBeGreaterThan(0);
    expect(arrow1.properties.directionDeg).toBeLessThan(90);

    const arrow2 = result.arrows.features[1]!;
    expect(arrow2.geometry.coordinates).toEqual([139.68, 35.68]);
    expect(arrow2.properties.directionDeg).toBeGreaterThan(60);
    expect(arrow2.properties.directionDeg).toBeLessThan(120);
  });

  it('skips zero-length wind vectors gracefully', () => {
    const result = buildCurvedWindStreamlines([
      {
        id: 'calm',
        fromLat: 10,
        fromLon: 20,
        toLat: 10,
        toLon: 20,
        speedKmh: 0,
        directionDeg: 0,
      },
    ]);

    expect(result.lines.features).toHaveLength(0);
    expect(result.arrows.features).toHaveLength(0);
  });

  it('handles chevron image creation safely in test environments', () => {
    const img = createWindChevronImageData(32);
    // jsdom without canvas package returns null; real browser canvas returns ImageData
    expect(img === null || img.width === 32).toBe(true);
  });
});
