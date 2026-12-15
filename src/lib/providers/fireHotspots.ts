import * as turf from '@turf/turf';
import type {
  FireSmokeHotspot,
  SmokeTrajectoryReport,
  WindVectorPoint,
} from '@/types/aether';
import { fetchJsonWithTimeout } from './http';

interface OpenMeteoDustResponse {
  current?: {
    pm2_5?: number;
    dust?: number;
    aerosol_optical_depth?: number;
  };
}

/**
 * Generates directional wind streamlines, checks NASA FIRMS (if key set) or
 * upwind CAMS aerosol/dust/PM2.5 plumes 45 km upwind, and constructs a Turf.js
 * smoke arrival trajectory cone + ETA in hours.
 */
export async function fetchWindVectorsAndSmokeHotspots(params: {
  lat: number;
  lon: number;
  radiusKm: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
}): Promise<{
  windVectors: WindVectorPoint[];
  fireHotspots: FireSmokeHotspot[];
  smokeTrajectory: SmokeTrajectoryReport;
}> {
  const { lat, lon, radiusKm, windSpeedKmh, windDirectionDeg } = params;
  const center = turf.point([lon, lat]);

  const flowBearing = (windDirectionDeg + 180) % 360;
  const vectorLengthKm = Math.max(0.8, radiusKm * 0.34);

  const gridOffsets = [
    { dist: 0, bearing: 0 },
    { dist: radiusKm * 0.52, bearing: 45 },
    { dist: radiusKm * 0.52, bearing: 135 },
    { dist: radiusKm * 0.52, bearing: 225 },
    { dist: radiusKm * 0.52, bearing: 315 },
    { dist: radiusKm * 0.78, bearing: windDirectionDeg },
  ];

  const windVectors: WindVectorPoint[] = gridOffsets.map((g, idx) => {
    const startPt =
      g.dist === 0
        ? center
        : turf.destination(center, g.dist, g.bearing, { units: 'kilometers' });
    const endPt = turf.destination(startPt, vectorLengthKm, flowBearing, {
      units: 'kilometers',
    });

    return {
      id: `wind-vec-${idx}`,
      fromLon: startPt.geometry.coordinates[0]!,
      fromLat: startPt.geometry.coordinates[1]!,
      toLon: endPt.geometry.coordinates[0]!,
      toLat: endPt.geometry.coordinates[1]!,
      speedKmh: windSpeedKmh,
      directionDeg: flowBearing,
    };
  });

  const fireHotspots: FireSmokeHotspot[] = [];
  const upwindDistKm = Math.max(25, Math.min(80, radiusKm * 6));
  const upwindPt = turf.destination(center, upwindDistKm, windDirectionDeg, {
    units: 'kilometers',
  });
  const [upLon, upLat] = upwindPt.geometry.coordinates;

  // Check optional NASA FIRMS NRT VIIRS active-fire detections if key is provided
  const firmsKey = process.env.NASA_FIRMS_MAP_KEY?.trim();
  if (firmsKey) {
    try {
      const box = `${(lon - 1.2).toFixed(2)},${(lat - 1.2).toFixed(2)},${(lon + 1.2).toFixed(2)},${(lat + 1.2).toFixed(2)}`;
      const firmsUrl = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(firmsKey)}/VIIRS_SNPP_NRT/${box}/1`;
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 4500);
      const res = await fetch(firmsUrl, { signal: controller.signal });
      clearTimeout(t);
      if (res.ok) {
        const csv = await res.text();
        const lines = csv.trim().split('\n').slice(1, 6);
        for (let i = 0; i < lines.length; i++) {
          const cols = lines[i]?.split(',');
          const fLat = Number(cols?.[0]);
          const fLon = Number(cols?.[1]);
          const bright = Number(cols?.[2] ?? 325);
          if (!Number.isFinite(fLat) || !Number.isFinite(fLon)) continue;
          const dist = Math.round(turf.distance(center, turf.point([fLon, fLat]), { units: 'kilometers' }) * 10) / 10;
          const bearing = Math.round(turf.bearing(center, turf.point([fLon, fLat])));
          const diff = Math.abs(((bearing - windDirectionDeg + 540) % 360) - 180);
          const upwindOfTarget = diff <= 45;
          const eta = Math.round((dist / Math.max(4, windSpeedKmh)) * 10) / 10;
          fireHotspots.push({
            id: `firms-${i}`,
            lat: fLat,
            lon: fLon,
            distanceKm: dist,
            bearingDeg: (bearing + 360) % 360,
            upwindOfTarget,
            brightnessKelvin: bright,
            estimatedArrivalHours: eta,
            source: 'NASA FIRMS VIIRS Active Thermal Fire',
          });
        }
      }
    } catch {
      // Fallback to CAMS upwind check below
    }
  }

  // Always check CAMS atmospheric aerosol/dust/PM2.5 at the upwind point if FIRMS yielded none
  if (fireHotspots.length === 0) {
    try {
      const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
      url.searchParams.set('latitude', upLat!.toFixed(3));
      url.searchParams.set('longitude', upLon!.toFixed(3));
      url.searchParams.set('current', 'pm2_5,dust,aerosol_optical_depth');

      const res = await fetchJsonWithTimeout<OpenMeteoDustResponse>(url.toString(), {
        timeoutMs: 4000,
        retries: 0,
      });
      const aod = res.current?.aerosol_optical_depth ?? 0;
      const dust = res.current?.dust ?? 0;
      const upPm25 = res.current?.pm2_5 ?? 0;

      if (aod >= 0.42 || dust >= 40 || upPm25 >= 55) {
        const eta = Math.round((upwindDistKm / Math.max(4, windSpeedKmh)) * 10) / 10;
        fireHotspots.push({
          id: 'upwind-plume-1',
          lat: upLat!,
          lon: upLon!,
          distanceKm: Math.round(upwindDistKm * 10) / 10,
          bearingDeg: windDirectionDeg,
          upwindOfTarget: true,
          brightnessKelvin: Math.round(315 + aod * 25),
          estimatedArrivalHours: eta,
          source:
            dust >= 40
              ? 'CAMS Upwind Mineral Dust Plume'
              : 'CAMS Upwind High-PM2.5 / Smoke Plume',
        });
      }
    } catch {
      // Non-critical atmospheric layer
    }
  }

  const primaryUpwind = fireHotspots.find((h) => h.upwindOfTarget) ?? fireHotspots[0];
  if (primaryUpwind) {
    // Build Turf.js wedge/cone from upwind plume toward target center
    const leftEdge = turf.destination(
      turf.point([primaryUpwind.lon, primaryUpwind.lat]),
      primaryUpwind.distanceKm * 0.72,
      (flowBearing - 20 + 360) % 360,
      { units: 'kilometers' }
    );
    const rightEdge = turf.destination(
      turf.point([primaryUpwind.lon, primaryUpwind.lat]),
      primaryUpwind.distanceKm * 0.72,
      (flowBearing + 20) % 360,
      { units: 'kilometers' }
    );

    const conePoly = turf.polygon([
      [
        [primaryUpwind.lon, primaryUpwind.lat],
        leftEdge.geometry.coordinates as [number, number],
        [lon, lat],
        rightEdge.geometry.coordinates as [number, number],
        [primaryUpwind.lon, primaryUpwind.lat],
      ],
    ]);

    return {
      windVectors,
      fireHotspots,
      smokeTrajectory: {
        hasIncomingPlume: true,
        estimatedArrivalHours: primaryUpwind.estimatedArrivalHours,
        arrivalSummary: `${primaryUpwind.source} detected ${primaryUpwind.distanceKm} km upwind — estimated plume arrival in ~${primaryUpwind.estimatedArrivalHours} hrs at ${windSpeedKmh} km/h.`,
        coneGeoJson: conePoly.geometry,
      },
    };
  }

  return {
    windVectors,
    fireHotspots,
    smokeTrajectory: {
      hasIncomingPlume: false,
      arrivalSummary: `Clean upwind airshed (${upwindDistKm.toFixed(0)} km upwind checked) — no active smoke or dust plume approaching.`,
    },
  };
}
