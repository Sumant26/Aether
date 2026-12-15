-- Aether Global Air Quality Intelligence — PostgreSQL + PostGIS Schema
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. Cached geocoded locations & spatial metadata
CREATE TABLE IF NOT EXISTS locations (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  country_code CHAR(2),
  country_name TEXT,
  admin1 TEXT,
  climate_zone TEXT NOT NULL,
  geom GEOGRAPHY(Point, 4326) NOT NULL,
  elevation_m DOUBLE PRECISION,
  population BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_locations_geom ON locations USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_locations_name_trgm ON locations USING GIN (name gin_trgm_ops);

-- 2. Historical & current AQI snapshots (time-series)
CREATE TABLE IF NOT EXISTS aqi_observations (
  id BIGSERIAL PRIMARY KEY,
  location_id BIGINT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  observed_at TIMESTAMPTZ NOT NULL,
  us_aqi INTEGER NOT NULL,
  pm25 DOUBLE PRECISION,
  pm10 DOUBLE PRECISION,
  no2 DOUBLE PRECISION,
  so2 DOUBLE PRECISION,
  o3 DOUBLE PRECISION,
  co DOUBLE PRECISION,
  source TEXT NOT NULL,
  confidence TEXT NOT NULL DEFAULT 'model',
  UNIQUE (location_id, observed_at, source)
);

CREATE INDEX IF NOT EXISTS idx_aqi_obs_loc_time ON aqi_observations (location_id, observed_at DESC);

-- 3. Spatial cache for full location intelligence reports (radius-aware)
CREATE TABLE IF NOT EXISTS analysis_cache (
  id BIGSERIAL PRIMARY KEY,
  cache_key TEXT NOT NULL UNIQUE,
  center_geom GEOGRAPHY(Point, 4326) NOT NULL,
  radius_km DOUBLE PRECISION NOT NULL,
  payload JSONB NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analysis_cache_geom ON analysis_cache USING GIST (center_geom);
CREATE INDEX IF NOT EXISTS idx_analysis_cache_expires ON analysis_cache (expires_at);

-- 4. Curated & live-grounded government clean-air policies
CREATE TABLE IF NOT EXISTS government_policies (
  id BIGSERIAL PRIMARY KEY,
  scope TEXT NOT NULL CHECK (scope IN ('global', 'country', 'city')),
  country_code CHAR(2),
  city_name TEXT,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  status TEXT NOT NULL,
  target_year INTEGER,
  source_url TEXT NOT NULL,
  last_verified DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE INDEX IF NOT EXISTS idx_policies_country ON government_policies (country_code, scope);

-- 5. Curated & live-grounded private companies / climate-tech organizations
CREATE TABLE IF NOT EXISTS private_initiatives (
  id BIGSERIAL PRIMARY KEY,
  scope TEXT NOT NULL CHECK (scope IN ('global', 'country', 'city')),
  country_code CHAR(2),
  organization TEXT NOT NULL,
  sector TEXT NOT NULL,
  action_summary TEXT NOT NULL,
  website_url TEXT NOT NULL,
  last_verified DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE INDEX IF NOT EXISTS idx_private_country ON private_initiatives (country_code, scope);

-- 6. Proposed planting & intervention zones stored as PostGIS polygons
CREATE TABLE IF NOT EXISTS intervention_zones (
  id BIGSERIAL PRIMARY KEY,
  location_id BIGINT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  zone_type TEXT NOT NULL,
  label TEXT NOT NULL,
  priority_score DOUBLE PRECISION NOT NULL,
  area_hectares DOUBLE PRECISION NOT NULL,
  estimated_trees INTEGER NOT NULL,
  zone_geom GEOMETRY(Polygon, 4326) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_intervention_zones_geom ON intervention_zones USING GIST (zone_geom);

-- 7. Saved user watchlist locations & AQI alert thresholds
CREATE TABLE IF NOT EXISTS watchlist_locations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  display_name TEXT NOT NULL,
  country_code CHAR(2),
  geom GEOGRAPHY(Point, 4326) NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lon DOUBLE PRECISION NOT NULL,
  alert_threshold_aqi INTEGER NOT NULL DEFAULT 100,
  last_us_aqi INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_watchlist_geom ON watchlist_locations USING GIST (geom);

-- 8. Citizen & community tree-survival tracker
CREATE TABLE IF NOT EXISTS tree_plantings (
  id TEXT PRIMARY KEY,
  location_name TEXT NOT NULL,
  species_name TEXT NOT NULL,
  tree_count INTEGER NOT NULL CHECK (tree_count > 0),
  survival_percent INTEGER NOT NULL DEFAULT 100 CHECK (survival_percent BETWEEN 0 AND 100),
  planted_by TEXT NOT NULL DEFAULT 'Community',
  notes TEXT,
  geom GEOGRAPHY(Point, 4326) NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lon DOUBLE PRECISION NOT NULL,
  planted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tree_plantings_geom ON tree_plantings USING GIST (geom);
