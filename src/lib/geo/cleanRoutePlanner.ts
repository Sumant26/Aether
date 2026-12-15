import * as turf from '@turf/turf';
import type {
  CommuteRouteOption,
  ExistingTreeZoneFeature,
  GroundSensorStation,
} from '@/types/aether';
import { fetchJsonWithTimeout } from '@/lib/providers/http';

interface OsrmResponse {
  routes?: Array<{
    distance: number;
    duration: number;
    geometry: GeoJSON.LineString;
  }>;
}

function scoreRouteExposure(
  geometry: GeoJSON.LineString,
  distanceMeters: number,
  durationSec: number,
  label: string,
  id: string,
  baselinePm25: number,
  canopyZones: ExistingTreeZoneFeature[],
  sensors: GroundSensorStation[]
): CommuteRouteOption {
  const line = turf.lineString(geometry.coordinates);
  const lengthKm = Math.max(0.1, Math.round((distanceMeters / 1000) * 100) / 100);
  const samples = 8;
  let canopyHits = 0;
  let pmSum = 0;

  for (let i = 0; i <= samples; i++) {
    const pt = turf.along(line, (lengthKm * i) / samples, { units: 'kilometers' });

    let insideCanopy = false;
    for (const cz of canopyZones) {
      if (turf.booleanPointInPolygon(pt, cz.geometry)) {
        insideCanopy = true;
        break;
      }
    }
    if (insideCanopy) canopyHits++;

    let localPm = baselinePm25;
    if (sensors.length > 0) {
      let minDist = Infinity;
      let nearestPm = baselinePm25;
      for (const s of sensors) {
        const d = turf.distance(pt, turf.point([s.lon, s.lat]), { units: 'kilometers' });
        if (d < minDist) {
          minDist = d;
          nearestPm = s.pm25;
        }
      }
      localPm = nearestPm;
    }

    // Vegetative shade reduces street-level particulate inhalation by ~20% inside parks
    pmSum += insideCanopy ? localPm * 0.8 : localPm;
  }

  const canopyShadePercent = Math.round((canopyHits / (samples + 1)) * 100);
  const estimatedAvgPm25 = Math.round((pmSum / (samples + 1)) * 10) / 10;
  const durationMin = Math.max(1, Math.round(durationSec / 60));
  // Exposure = average PM2.5 × duration factor (clean air + shorter time)
  const exposureScore = Math.round(estimatedAvgPm25 * (durationMin / 10) * 10) / 10;

  return {
    id,
    label,
    distanceKm: lengthKm,
    durationMin,
    estimatedAvgPm25,
    exposureScore,
    canopyShadePercent,
    isCleanest: false,
    geometry,
  };
}

function buildFallbackRoutes(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number
): Array<{ label: string; distance: number; duration: number; geometry: GeoJSON.LineString }> {
  const start = turf.point([fromLon, fromLat]);
  const end = turf.point([toLon, toLat]);
  const directDistKm = Math.max(0.2, turf.distance(start, end, { units: 'kilometers' }));
  const bearing = turf.bearing(start, end);
  const mid = turf.midpoint(start, end);

  const leftWay = turf.destination(mid, directDistKm * 0.16, bearing - 90, { units: 'kilometers' });
  const rightWay = turf.destination(mid, directDistKm * 0.16, bearing + 90, { units: 'kilometers' });

  const walkingSpeedMps = 1.35;
  return [
    {
      label: 'Direct Street Corridor',
      distance: directDistKm * 1000,
      duration: (directDistKm * 1000) / walkingSpeedMps,
      geometry: {
        type: 'LineString',
        coordinates: [
          [fromLon, fromLat],
          [toLon, toLat],
        ],
      },
    },
    {
      label: 'Green Canopy Detour A',
      distance: directDistKm * 1120,
      duration: (directDistKm * 1120) / walkingSpeedMps,
      geometry: {
        type: 'LineString',
        coordinates: [
          [fromLon, fromLat],
          leftWay.geometry.coordinates as [number, number],
          [toLon, toLat],
        ],
      },
    },
    {
      label: 'Parkside Quiet Detour B',
      distance: directDistKm * 1140,
      duration: (directDistKm * 1140) / walkingSpeedMps,
      geometry: {
        type: 'LineString',
        coordinates: [
          [fromLon, fromLat],
          rightWay.geometry.coordinates as [number, number],
          [toLon, toLat],
        ],
      },
    },
  ];
}

export async function planCleanestCommuteRoutes(params: {
  fromLat: number;
  fromLon: number;
  toLat: number;
  toLon: number;
  mode: 'foot' | 'cycling';
  baselinePm25: number;
  canopyZones?: ExistingTreeZoneFeature[];
  sensors?: GroundSensorStation[];
}): Promise<CommuteRouteOption[]> {
  const {
    fromLat,
    fromLon,
    toLat,
    toLon,
    mode,
    baselinePm25,
    canopyZones = [],
    sensors = [],
  } = params;

  let rawRoutes: Array<{
    label: string;
    distance: number;
    duration: number;
    geometry: GeoJSON.LineString;
  }> = [];

  try {
    const profile = mode === 'cycling' ? 'bike' : 'foot';
    const url = `https://router.project-osrm.org/route/v1/${profile}/${fromLon.toFixed(5)},${fromLat.toFixed(5)};${toLon.toFixed(5)},${toLat.toFixed(5)}?alternatives=true&overview=full&geometries=geojson`;
    const res = await fetchJsonWithTimeout<OsrmResponse>(url, {
      timeoutMs: 4500,
      retries: 0,
    });
    if (res.routes && res.routes.length > 0) {
      rawRoutes = res.routes.slice(0, 3).map((r, i) => ({
        label: i === 0 ? 'Primary OSRM Path' : `Alternative Path ${i + 1}`,
        distance: r.distance,
        duration: r.duration,
        geometry: r.geometry,
      }));
    }
  } catch {
    // Fallback to Turf.js multi-path routing
  }

  if (rawRoutes.length < 2) {
    const fallbacks = buildFallbackRoutes(fromLat, fromLon, toLat, toLon);
    rawRoutes = rawRoutes.length === 1 ? [rawRoutes[0]!, fallbacks[1]!, fallbacks[2]!] : fallbacks;
  }

  const scored = rawRoutes.map((r, idx) =>
    scoreRouteExposure(
      r.geometry,
      r.distance,
      r.duration,
      r.label,
      `route-${idx}`,
      baselinePm25,
      canopyZones,
      sensors
    )
  );

  scored.sort((a, b) => a.exposureScore - b.exposureScore);
  if (scored[0]) {
    scored[0].isCleanest = true;
    scored[0].label = `${scored[0].label} (Cleanest Air)`;
  }

  return scored;
}
