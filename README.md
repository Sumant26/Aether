# Aether — Global Air Quality Intelligence & Ecological Planner

**Aether** is a scalable, full-stack **Next.js (TypeScript) + MapLibre GL + Turf.js + PostgreSQL/PostGIS** platform that analyzes air quality, historical trends, future projections, pollution sources, government & private initiatives, and urban forestry strategies for **any coordinate or city on Earth**.

---

## Core Capabilities (All 15 Pillars + Extensions)

1. **Current AQI & Pollutant Breakdown**: US EPA & European AQI, PM2.5, PM10, NO₂, SO₂, O₃, CO, WHO 2021 guideline exceedance ratio, and cigarette-equivalent exposure.
2. **Historical AQI Over the Years**: Multi-year Copernicus CAMS archives & regional reanalysis curves + worst seasonal window.
3. **Future AQI Projection ("As-Is" / BAU)**: Linear trend regression with confidence bounds vs. intervention scenarios.
4. **Interactive "What-If" Simulator**: Live sliders for trees planted, EV transition, industrial scrubbers, clean cooking/waste bans, and dust control.
5. **Government Policies & Private Companies**: Verified national/global clean-air regulations and climate-tech organizations with source URLs.
6. **Tree & Native Biodiversity Intelligence**:
   - Estimated existing tree count & canopy % over the selected geodesic radius
   - Locally recorded flora (GBIF + OpenStreetMap) + climate-matched **native trees to plant** and **species to avoid**
   - **1-Tree Impact**: i-Tree Eco dry-deposition estimates (PM2.5, O₃/NO₂/SO₂, CO₂, cooling)
   - **Tree Requirement & Capacity**: Theoretical offset vs. realistic plantable land + honest **Tree-vs-Source Gap** analysis
7. **Action Playbook (What, How, Where, Other Ways, Top Recommendations)**:
   - Interactive **MapLibre GL** map displaying **Turf.js** geodesic boundaries and priority planting polygons (roadside buffers, upwind industrial belts, civic/school shields, heat-island parks).
8. **Exportable Action Brief**: Downloadable `.md` brief for any location.

---

## Quick Start

```bash
# 1. Install dependencies (automatically sets up Husky git hooks)
npm install

# 2. Optional: Start PostgreSQL + PostGIS for persistent spatial caching
docker compose up -d
cp .env.example .env
npm run db:migrate

# 3. Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> **Note:** The app works out-of-the-box **without** API keys or a running database by using open atmospheric/biodiversity APIs and an in-memory bounded TTL LRU cache with singleflight request coalescing. Connecting PostgreSQL + PostGIS enables persistent `ST_DWithin` spatial caching and observation storage.

---

## Quality, Testing & Git Hooks

```bash
npm run typecheck   # Strict TypeScript check
npm run lint        # ESLint (0 warnings allowed)
npm test            # Full Vitest unit, integration & component suite
npm run build       # Production Next.js build
```

Husky runs `lint-staged` + `typecheck` on `pre-commit` and `npm test` + `npm run build` on `pre-push`.

---

## Documentation Index

- [Architecture & Scalability](docs/ARCHITECTURE.md)
- [Scientific & Ecological Models](docs/SCIENTIFIC_MODEL.md)
- [Security & Rate Limiting](docs/SECURITY.md)
- [API Reference](docs/API.md)
- [Deployment & PostGIS Guide](docs/DEPLOYMENT.md)
