# System Architecture & Scalability

## Overview

Aether uses a single-language **TypeScript** full-stack architecture built on **Next.js App Router**, **Zustand**, **MapLibre GL**, **Turf.js**, and **PostgreSQL + PostGIS**.

```
Client (Responsive React + MapLibre GL + Recharts + Zustand)
   │
   ├── GET /api/geocode?q=...      ──► Rate Limiter ──► L1 LRU Cache ──► Open-Meteo Geocoding
   │
   └── GET /api/analyze?lat&lon&r  ──► Rate Limiter ──► L1 LRU + Singleflight
                                                            │
                                                            ▼
                                                 L2 PostGIS Spatial Cache (ST_DWithin 1.5 km)
                                                            │ (cache miss)
                                                            ▼
                                       Parallel Provider Fan-Out (Promise.allSettled)
                                       ├── Copernicus CAMS / Open-Meteo Air Quality & Weather
                                       ├── GBIF Biodiversity API & Overpass OSM Parks/Roads
                                       ├── Turf.js Geodesic Boundary & Planting Zones
                                       └── Science Engines (AQI, Forecast, i-Tree, Playbook)
```

## High-Throughput & Efficiency Design

1. **Two-Tier Caching (L1 + L2)**:
   - **L1 (`TtlLruCache`)**: Bounded-memory LRU cache (`maxEntries = 300`, 15 min TTL) prevents unbounded RAM growth under heavy traffic.
   - **Singleflight Request Coalescing**: Concurrent requests for the same coordinate/radius share a single in-flight upstream promise instead of triggering duplicate API calls (eliminating thundering-herd spikes).
   - **L2 (`analysis_cache` in PostGIS)**: Uses a GIST spatial index and `ST_DWithin(..., 1500)` so nearby coordinate clicks within 1.5 km share cached analyses across horizontal Next.js instances.
2. **Parallel Non-Blocking Providers**:
   - External APIs run concurrently with strict timeouts (`4.5s–9s`) and graceful fallbacks (`Promise.allSettled`) so a slow upstream biodiversity or Overpass server never stalls the entire AQI dashboard.
3. **Client-Side What-If Simulation**:
   - The interactive intervention simulator runs pure TypeScript calculations locally in milliseconds with zero network round-trips per slider drag.
4. **Request Cancellation**:
   - `useAetherStore` aborts stale `fetch` calls with `AbortController` when a user clicks rapidly across the map.
