import type { WindVectorPoint } from '@/types/aether';

export interface WindStreamlineGeoJson {
  lines: GeoJSON.FeatureCollection<GeoJSON.LineString, { id: string; speedKmh: number }>;
  arrows: GeoJSON.FeatureCollection<
    GeoJSON.Point,
    { id: string; speedKmh: number; directionDeg: number }
  >;
}

/**
 * Computes compass bearing (0° = North, 90° = East) from point A to point B.
 */
function computeSegmentBearing(fromLon: number, fromLat: number, toLon: number, toLat: number): number {
  const midLatRad = (((fromLat + toLat) / 2) * Math.PI) / 180;
  const dx = (toLon - fromLon) * Math.cos(midLatRad);
  const dy = toLat - fromLat;
  const deg = (Math.atan2(dx, dy) * 180) / Math.PI;
  return (deg + 360) % 360;
}

/**
 * Converts straight wind vectors into smoothly curved atmospheric streamlines
 * plus tangent-aligned endpoint arrow features for MapLibre rendering.
 */
export function buildCurvedWindStreamlines(vectors: WindVectorPoint[]): WindStreamlineGeoJson {
  const lineFeatures: GeoJSON.Feature<GeoJSON.LineString, { id: string; speedKmh: number }>[] = [];
  const arrowFeatures: GeoJSON.Feature<
    GeoJSON.Point,
    { id: string; speedKmh: number; directionDeg: number }
  >[] = [];

  const steps = 12;

  vectors.forEach((v, idx) => {
    const midLatRad = (((v.fromLat + v.toLat) / 2) * Math.PI) / 180;
    const cosLat = Math.max(0.2, Math.cos(midLatRad));
    const dx = (v.toLon - v.fromLon) * cosLat;
    const dy = v.toLat - v.fromLat;
    const len = Math.hypot(dx, dy);

    if (len < 1e-7) return;

    // Alternating gentle arc direction creates natural-looking wind flow ribbons
    const arcSign = idx % 2 === 0 ? 1 : -1;
    const amplitude = len * (0.09 + (idx % 3) * 0.02) * arcSign;
    const perpLon = (-dy / len / cosLat) * amplitude;
    const perpLat = (dx / len) * amplitude;

    const coords: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const arc = Math.sin(t * Math.PI);
      const lon = v.fromLon + (v.toLon - v.fromLon) * t + perpLon * arc;
      const lat = v.fromLat + (v.toLat - v.fromLat) * t + perpLat * arc;
      coords.push([lon, lat]);
    }

    const prev = coords[coords.length - 2]!;
    const tip = coords[coords.length - 1]!;
    const tipBearing = computeSegmentBearing(prev[0], prev[1], tip[0], tip[1]);

    lineFeatures.push({
      type: 'Feature',
      properties: { id: v.id, speedKmh: v.speedKmh },
      geometry: {
        type: 'LineString',
        coordinates: coords,
      },
    });

    arrowFeatures.push({
      type: 'Feature',
      properties: {
        id: `${v.id}-arrow`,
        speedKmh: v.speedKmh,
        directionDeg: tipBearing,
      },
      geometry: {
        type: 'Point',
        coordinates: tip,
      },
    });
  });

  return {
    lines: { type: 'FeatureCollection', features: lineFeatures },
    arrows: { type: 'FeatureCollection', features: arrowFeatures },
  };
}

/**
 * Generates an SDF-compatible crisp chevron arrowhead image for MapLibre `addImage`.
 */
export function createWindChevronImageData(size = 32): ImageData | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2.5, size * 0.13);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Upward-pointing chevron (0° = North)
  const cx = size / 2;
  const tipY = size * 0.22;
  const wingY = size * 0.72;
  const wingSpread = size * 0.28;

  ctx.beginPath();
  ctx.moveTo(cx - wingSpread, wingY);
  ctx.lineTo(cx, tipY);
  ctx.lineTo(cx + wingSpread, wingY);
  ctx.stroke();

  return ctx.getImageData(0, 0, size, size);
}
