# Scientific & Ecological Models

## 1. US EPA AQI Calculation (`src/lib/science/aqi.ts`)
- Implements piecewise linear interpolation over US EPA 2024 PM2.5 breakpoints and standard PM10, O₃, NO₂, SO₂, and CO thresholds.
- Calculates the **WHO 2021 Annual PM2.5 Ratio** (`pm25 / 5.0 µg/m³`) and Berkeley Earth **cigarette-equivalent** exposure (`pm25 / 22`).

## 2. Historical Aggregation & Forecasting (`src/lib/science/forecast.ts`)
- Aggregates multi-year Copernicus CAMS hourly PM2.5 archives into annual mean, peak, and minimum AQI curves.
- **Business-As-Usual (BAU) Projection**: Fits a damped linear regression (`|slope| <= 2.5 µg/m³/yr`) over historical annual averages with widening uncertainty bounds.
- **Interactive Intervention Model**:
  - **Tree maturity ramp**: Saplings scale linearly to full deposition capacity over 8 years (`yearsElapsed / 8`), scientifically capped at max ~8% area-wide PM2.5 reduction so the UI never over-promises what trees alone can achieve.
  - **Emission-source controls**: EV adoption, industrial scrubbers, clean cooking/waste-burn bans, and dust suppression ramp over 4 years with combined caps.

## 3. Single-Tree & Urban Forest Capacity (`src/lib/science/treeModel.ts`)
- **One Tree Impact**: Derived from USDA **i-Tree Eco** dry-deposition and sequestration ranges (~70–220 g PM2.5/yr, ~400–1,400 g O₃+NO₂+SO₂/yr, ~12–25 kg CO₂/yr) scaled by biome growing-season factor and ambient PM2.5 concentration.
- **Tree Count Estimation**: Combines climate-zone canopy baselines adjusted by OpenStreetMap parks/forests/roads (`canopyCoverPercent`) over the exact **Turf.js** geodesic area (`km²`), divided by regional average crown area (`24–38 m²`).
- **Tree-vs-Source Gap**: Compares theoretical atmospheric load offset against realistic open plantable hectares (`6%–14%` of non-canopy urban land at `280 trees/ha`).

## 4. Biome & Native Flora Matching (`src/lib/science/climateAndSpecies.ts`)
- Classifies coordinates into 8 biomes (Tropical Wet, Tropical Savanna, Arid/Semi-Arid, Mediterranean, Humid Subtropical, Temperate, Boreal, Alpine).
- Combines live **GBIF** botanical observations with curated high-PM-capture native species and flags high-VOC or invasive species to avoid.
