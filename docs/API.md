# API Reference

## `GET /api/health`
Returns runtime status and PostgreSQL/PostGIS connection state.

**Response `200 OK`**
```json
{
  "status": "ok",
  "service": "aether-aqi",
  "timestamp": "2026-12-14T08:00:00.000Z",
  "database": { "status": "connected", "postgisVersion": "3.4 USE_GEOS=1..." }
}
```

---

## `GET /api/geocode?q=<query>`
Searches global locations (cities, towns, regions).

- **Query params**: `q` (string, 2–120 chars)
- **Errors**: `400` invalid query, `429` rate limit exceeded, `502` upstream geocoder failure

---

## `GET /api/analyze?lat=<lat>&lon=<lon>&radiusKm=<r>` & `POST /api/analyze`
Generates the complete Air Quality, 48-hour Planner, Satellite NDVI, Ecological, Forecasting, Cost/ROI, and Action Intelligence report.

- **Query params (`GET`) / JSON body (`POST`)**:
  - `lat` (number, `-85` to `85`, required)
  - `lon` (number, `-180` to `180`, required)
  - `radiusKm` (number, `1` to `50`, default `5`)
  - `polygon` (`POST` only, optional GeoJSON `Polygon` drawn on map)
  - Optional metadata overrides: `name`, `country`, `countryCode`, `admin1`
- **Response `200 OK`**: `LocationAnalysisReport` JSON containing:
  `location`, `boundaryGeoJson`, `currentAqi` (with `localScales`), `forecast48h`, `historicalTrends`, `futureProjection`, `sourceAttribution`, `groundSensors`, `windVectors`, `fireHotspots`, `vulnerableSites`, `governmentInitiatives`, `privateInitiatives`, `corporateOpportunities`, `treeIntelligence` (with `satelliteSummary` & `existingTreeZones`), `actionPlaybook` (with `keepAqiGoodForever` & `costAndRoi`), and `otherDetails`.

---

## `GET | POST | DELETE /api/watchlist`
Manages saved watchlist locations and custom AQI spike alert thresholds (PostGIS `watchlist_locations` with in-memory fallback).

---

## `GET | POST | PATCH /api/tree-tracker`
Logs community tree plantings (`speciesName`, `treeCount`, `plantedBy`, coordinates) and updates survival percentages (`tree_plantings` in PostGIS with in-memory fallback).
