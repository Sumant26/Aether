import { safeQuery } from './client';
import type {
  LocationAnalysisReport,
  TreePlantingLog,
  WatchlistEntry,
} from '@/types/aether';

interface CachedRow {
  payload: LocationAnalysisReport;
}

// Graceful in-memory fallback stores when DATABASE_URL is not configured
const memoryWatchlist = new Map<string, WatchlistEntry>();
const memoryTreePlantings = new Map<string, TreePlantingLog>();

/**
 * PostGIS-backed spatial repository for caching location reports,
 * managing watchlist alerts, and tracking community tree plantings.
 */
export const spatialRepository = {
  async findCachedAnalysis(
    cacheKey: string,
    lat: number,
    lon: number,
    radiusKm: number
  ): Promise<LocationAnalysisReport | null> {
    const exact = await safeQuery<CachedRow>(
      `SELECT payload
       FROM analysis_cache
       WHERE cache_key = $1 AND expires_at > NOW()
       LIMIT 1`,
      [cacheKey]
    );
    if (exact?.rows[0]?.payload) {
      return exact.rows[0].payload;
    }

    const nearby = await safeQuery<CachedRow>(
      `SELECT payload
       FROM analysis_cache
       WHERE radius_km = $1
         AND expires_at > NOW()
         AND ST_DWithin(
           center_geom,
           ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography,
           1500
         )
       ORDER BY ST_Distance(
         center_geom,
         ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography
       ) ASC
       LIMIT 1`,
      [radiusKm, lon, lat]
    );

    return nearby?.rows[0]?.payload ?? null;
  },

  async saveCachedAnalysis(
    cacheKey: string,
    lat: number,
    lon: number,
    radiusKm: number,
    payload: LocationAnalysisReport,
    ttlSeconds: number
  ): Promise<void> {
    await safeQuery(
      `INSERT INTO analysis_cache (cache_key, center_geom, radius_km, payload, expires_at)
       VALUES (
         $1,
         ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography,
         $4,
         $5::jsonb,
         NOW() + ($6 * INTERVAL '1 second')
       )
       ON CONFLICT (cache_key) DO UPDATE SET
         payload = EXCLUDED.payload,
         expires_at = EXCLUDED.expires_at,
         created_at = NOW()`,
      [cacheKey, lon, lat, radiusKm, JSON.stringify(payload), ttlSeconds]
    );
  },

  async upsertLocationSnapshot(report: LocationAnalysisReport): Promise<void> {
    const { location, currentAqi } = report;
    const slug = `${location.lat.toFixed(3)}_${location.lon.toFixed(3)}`;

    const locResult = await safeQuery<{ id: number }>(
      `INSERT INTO locations (slug, name, country_code, country_name, admin1, climate_zone, geom, elevation_m)
       VALUES (
         $1, $2, $3, $4, $5, $6,
         ST_SetSRID(ST_MakePoint($7, $8), 4326)::geography,
         $9
       )
       ON CONFLICT (slug) DO UPDATE SET
         name = EXCLUDED.name,
         climate_zone = EXCLUDED.climate_zone,
         updated_at = NOW()
       RETURNING id`,
      [
        slug,
        location.name,
        location.countryCode ?? null,
        location.country ?? null,
        location.admin1 ?? null,
        report.otherDetails.climateZone,
        location.lon,
        location.lat,
        location.elevationMeters ?? null,
      ]
    );

    const locationId = locResult?.rows[0]?.id;
    if (!locationId) return;

    await safeQuery(
      `INSERT INTO aqi_observations (
         location_id, observed_at, us_aqi, pm25, pm10, no2, so2, o3, co, source, confidence
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (location_id, observed_at, source) DO NOTHING`,
      [
        locationId,
        currentAqi.observedAt,
        currentAqi.usAqi,
        currentAqi.pollutants.pm25,
        currentAqi.pollutants.pm10,
        currentAqi.pollutants.no2,
        currentAqi.pollutants.so2,
        currentAqi.pollutants.o3,
        currentAqi.pollutants.co,
        currentAqi.sourceLabel,
        currentAqi.confidence,
      ]
    );
  },

  // --- Watchlist Repository ---
  async listWatchlist(): Promise<WatchlistEntry[]> {
    const res = await safeQuery<{
      id: string;
      name: string;
      display_name: string;
      country_code: string | null;
      lat: number;
      lon: number;
      alert_threshold_aqi: number;
      last_us_aqi: number | null;
      created_at: string;
    }>(
      `SELECT id, name, display_name, country_code, lat, lon, alert_threshold_aqi, last_us_aqi, created_at
       FROM watchlist_locations
       ORDER BY created_at DESC
       LIMIT 50`
    );

    if (!res) {
      return Array.from(memoryWatchlist.values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
    }

    return res.rows.map((r) => ({
      id: r.id,
      name: r.name,
      displayName: r.display_name,
      countryCode: r.country_code ?? undefined,
      lat: r.lat,
      lon: r.lon,
      alertThresholdAqi: r.alert_threshold_aqi,
      lastUsAqi: r.last_us_aqi ?? undefined,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  },

  async addWatchlistEntry(entry: WatchlistEntry): Promise<WatchlistEntry> {
    const dbRes = await safeQuery(
      `INSERT INTO watchlist_locations (
         id, name, display_name, country_code, geom, lat, lon, alert_threshold_aqi, last_us_aqi
       )
       VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography, $6, $5, $7, $8)
       ON CONFLICT (id) DO UPDATE SET
         alert_threshold_aqi = EXCLUDED.alert_threshold_aqi,
         last_us_aqi = EXCLUDED.last_us_aqi`,
      [
        entry.id,
        entry.name,
        entry.displayName,
        entry.countryCode ?? null,
        entry.lon,
        entry.lat,
        entry.alertThresholdAqi,
        entry.lastUsAqi ?? null,
      ]
    );
    if (!dbRes) {
      memoryWatchlist.set(entry.id, entry);
    }
    return entry;
  },

  async removeWatchlistEntry(id: string): Promise<void> {
    const dbRes = await safeQuery('DELETE FROM watchlist_locations WHERE id = $1', [id]);
    if (!dbRes) {
      memoryWatchlist.delete(id);
    }
  },

  // --- Tree Survival Tracker Repository ---
  async listTreePlantings(lat?: number, lon?: number): Promise<TreePlantingLog[]> {
    const res =
      lat != null && lon != null
        ? await safeQuery<{
            id: string;
            location_name: string;
            species_name: string;
            tree_count: number;
            survival_percent: number;
            planted_by: string;
            notes: string | null;
            lat: number;
            lon: number;
            planted_at: string;
            last_checked_at: string;
          }>(
            `SELECT id, location_name, species_name, tree_count, survival_percent, planted_by, notes, lat, lon, planted_at, last_checked_at
             FROM tree_plantings
             WHERE ST_DWithin(geom, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 50000)
             ORDER BY planted_at DESC
             LIMIT 100`,
            [lon, lat]
          )
        : await safeQuery<{
            id: string;
            location_name: string;
            species_name: string;
            tree_count: number;
            survival_percent: number;
            planted_by: string;
            notes: string | null;
            lat: number;
            lon: number;
            planted_at: string;
            last_checked_at: string;
          }>(
            `SELECT id, location_name, species_name, tree_count, survival_percent, planted_by, notes, lat, lon, planted_at, last_checked_at
             FROM tree_plantings
             ORDER BY planted_at DESC
             LIMIT 100`
          );

    if (!res) {
      return Array.from(memoryTreePlantings.values()).sort((a, b) =>
        b.plantedAt.localeCompare(a.plantedAt)
      );
    }

    return res.rows.map((r) => ({
      id: r.id,
      locationName: r.location_name,
      speciesName: r.species_name,
      treeCount: r.tree_count,
      survivalPercent: r.survival_percent,
      plantedBy: r.planted_by,
      notes: r.notes ?? undefined,
      lat: r.lat,
      lon: r.lon,
      plantedAt: new Date(r.planted_at).toISOString(),
      lastCheckedAt: new Date(r.last_checked_at).toISOString(),
    }));
  },

  async addTreePlanting(log: TreePlantingLog): Promise<TreePlantingLog> {
    const dbRes = await safeQuery(
      `INSERT INTO tree_plantings (
         id, location_name, species_name, tree_count, survival_percent, planted_by, notes, geom, lat, lon
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, ST_SetSRID(ST_MakePoint($8, $9), 4326)::geography, $9, $8)`,
      [
        log.id,
        log.locationName,
        log.speciesName,
        log.treeCount,
        log.survivalPercent,
        log.plantedBy,
        log.notes ?? null,
        log.lon,
        log.lat,
      ]
    );
    if (!dbRes) {
      memoryTreePlantings.set(log.id, log);
    }
    return log;
  },

  async updateTreeSurvival(id: string, survivalPercent: number): Promise<TreePlantingLog | null> {
    const nowIso = new Date().toISOString();
    const dbRes = await safeQuery<{
      id: string;
      location_name: string;
      species_name: string;
      tree_count: number;
      survival_percent: number;
      planted_by: string;
      notes: string | null;
      lat: number;
      lon: number;
      planted_at: string;
      last_checked_at: string;
    }>(
      `UPDATE tree_plantings
       SET survival_percent = $2, last_checked_at = NOW()
       WHERE id = $1
       RETURNING id, location_name, species_name, tree_count, survival_percent, planted_by, notes, lat, lon, planted_at, last_checked_at`,
      [id, survivalPercent]
    );

    if (!dbRes) {
      const existing = memoryTreePlantings.get(id);
      if (!existing) return null;
      const updated = { ...existing, survivalPercent, lastCheckedAt: nowIso };
      memoryTreePlantings.set(id, updated);
      return updated;
    }

    const r = dbRes.rows[0];
    if (!r) return null;
    return {
      id: r.id,
      locationName: r.location_name,
      speciesName: r.species_name,
      treeCount: r.tree_count,
      survivalPercent: r.survival_percent,
      plantedBy: r.planted_by,
      notes: r.notes ?? undefined,
      lat: r.lat,
      lon: r.lon,
      plantedAt: new Date(r.planted_at).toISOString(),
      lastCheckedAt: new Date(r.last_checked_at).toISOString(),
    };
  },
};
