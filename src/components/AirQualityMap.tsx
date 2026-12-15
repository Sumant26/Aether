'use client';

import { useCallback, useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import {
  Check,
  PenTool,
  Radio,
  Satellite,
  School,
  Sprout,
  Trees,
  Wind,
  X,
} from 'lucide-react';
import { LANGUAGES } from '@/lib/i18n/translations';
import { useAetherStore } from '@/store/useAetherStore';

const LIGHT_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
const DARK_STYLE_URL = 'https://tiles.openfreemap.org/styles/dark';

const SATELLITE_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    'esri-world-imagery': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
    },
  },
  layers: [
    {
      id: 'esri-world-imagery-layer',
      type: 'raster',
      source: 'esri-world-imagery',
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

function resolveMapStyle(theme: 'light' | 'dark', mapMode: 'street' | 'satellite') {
  if (mapMode === 'satellite') return SATELLITE_STYLE;
  return theme === 'dark' ? DARK_STYLE_URL : LIGHT_STYLE_URL;
}

export function AirQualityMap() {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const appliedStyleKeyRef = useRef<string>('light:street');

  const {
    theme,
    mapMode,
    language,
    toggleMapMode,
    report,
    selectedLocation,
    selectedZoneId,
    showExistingTrees,
    showPlantingZones,
    showGroundSensors,
    showWindAndPlumes,
    showVulnerableSites,
    isDrawingPolygon,
    drawnVertices,
    treePlantings,
    commuteRoutes,
    setShowExistingTrees,
    setShowPlantingZones,
    setShowGroundSensors,
    setShowWindAndPlumes,
    setShowVulnerableSites,
    setSelectedZoneId,
    startDrawingPolygon,
    cancelDrawingPolygon,
    addDrawnVertex,
    finishDrawingPolygon,
    analyzeCoordinates,
  } = useAetherStore();

  const syncMapData = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    try {
      if (!map.getStyle()) return;
    } catch {
      return;
    }

    const s = useAetherStore.getState();
    const r = s.report;

    // 1. Airshed boundary
    if (!map.getSource('analysis-boundary')) {
      map.addSource('analysis-boundary', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'analysis-boundary-fill',
        type: 'fill',
        source: 'analysis-boundary',
        paint: { 'fill-color': '#5ca98b', 'fill-opacity': 0.05 },
      });
      map.addLayer({
        id: 'analysis-boundary-line',
        type: 'line',
        source: 'analysis-boundary',
        paint: {
          'line-color': s.theme === 'dark' ? '#5ca98b' : '#2b6a53',
          'line-width': 1.6,
          'line-dasharray': [4, 3],
        },
      });
    }

    // 2. Existing tree canopy zones
    if (!map.getSource('existing-tree-zones')) {
      map.addSource('existing-tree-zones', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'existing-tree-zones-fill',
        type: 'fill',
        source: 'existing-tree-zones',
        paint: {
          'fill-color': s.theme === 'dark' ? '#5ca98b' : '#2b6a53',
          'fill-opacity': 0.28,
        },
      });
      map.addLayer({
        id: 'existing-tree-zones-outline',
        type: 'line',
        source: 'existing-tree-zones',
        paint: {
          'line-color': s.theme === 'dark' ? '#7ec4a7' : '#1f523f',
          'line-width': 1.5,
        },
      });
    }

    // 3. Add-trees expansion zones
    if (!map.getSource('planting-zones')) {
      map.addSource('planting-zones', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'planting-zones-fill',
        type: 'fill',
        source: 'planting-zones',
        paint: {
          'fill-color': ['case', ['==', ['get', 'selected'], true], '#d98752', '#b86b35'],
          'fill-opacity': ['case', ['==', ['get', 'selected'], true], 0.42, 0.22],
        },
      });
      map.addLayer({
        id: 'planting-zones-outline',
        type: 'line',
        source: 'planting-zones',
        paint: {
          'line-color': '#d98752',
          'line-width': 2,
          'line-dasharray': [3, 2],
        },
      });
    }

    // 4. Wind vectors & fire/smoke plumes
    if (!map.getSource('wind-vectors')) {
      map.addSource('wind-vectors', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'wind-vectors-line',
        type: 'line',
        source: 'wind-vectors',
        paint: {
          'line-color': s.theme === 'dark' ? '#7da6ba' : '#4c6b7c',
          'line-width': 2,
          'line-opacity': 0.65,
        },
      });
    }

    if (!map.getSource('fire-hotspots')) {
      map.addSource('fire-hotspots', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'fire-hotspots-circle',
        type: 'circle',
        source: 'fire-hotspots',
        paint: {
          'circle-radius': 8,
          'circle-color': '#d9534f',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
          'circle-opacity': 0.85,
        },
      });
    }

    if (!map.getSource('smoke-trajectory-cone')) {
      map.addSource('smoke-trajectory-cone', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'smoke-trajectory-fill',
        type: 'fill',
        source: 'smoke-trajectory-cone',
        paint: {
          'fill-color': '#d9534f',
          'fill-opacity': 0.16,
        },
      });
      map.addLayer({
        id: 'smoke-trajectory-outline',
        type: 'line',
        source: 'smoke-trajectory-cone',
        paint: {
          'line-color': '#d9534f',
          'line-width': 1.5,
          'line-dasharray': [3, 2],
        },
      });
    }

    if (!map.getSource('commute-routes')) {
      map.addSource('commute-routes', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'commute-routes-line',
        type: 'line',
        source: 'commute-routes',
        paint: {
          'line-color': ['case', ['==', ['get', 'isCleanest'], true], '#10b981', '#d98752'],
          'line-width': ['case', ['==', ['get', 'isCleanest'], true], 5, 3],
          'line-opacity': ['case', ['==', ['get', 'isCleanest'], true], 0.95, 0.7],
        },
      });
    }

    // 5. Ground sensors
    if (!map.getSource('ground-sensors')) {
      map.addSource('ground-sensors', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'ground-sensors-circle',
        type: 'circle',
        source: 'ground-sensors',
        paint: {
          'circle-radius': 6.5,
          'circle-color': '#3b82f6',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
        },
      });
    }

    // 6. Vulnerable sites (schools & hospitals)
    if (!map.getSource('vulnerable-sites')) {
      map.addSource('vulnerable-sites', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'vulnerable-sites-circle',
        type: 'circle',
        source: 'vulnerable-sites',
        paint: {
          'circle-radius': 5.5,
          'circle-color': '#d99b26',
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#ffffff',
        },
      });
    }

    // 7. Community tree plantings
    if (!map.getSource('community-trees')) {
      map.addSource('community-trees', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'community-trees-circle',
        type: 'circle',
        source: 'community-trees',
        paint: {
          'circle-radius': 6,
          'circle-color': '#10b981',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
        },
      });
    }

    // 8. Drawn polygon preview
    if (!map.getSource('drawn-polygon-preview')) {
      map.addSource('drawn-polygon-preview', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'drawn-polygon-line',
        type: 'line',
        source: 'drawn-polygon-preview',
        paint: {
          'line-color': '#d98752',
          'line-width': 2.5,
          'line-dasharray': [2, 2],
        },
      });
      map.addLayer({
        id: 'drawn-polygon-points',
        type: 'circle',
        source: 'drawn-polygon-preview',
        paint: {
          'circle-radius': 5,
          'circle-color': '#d98752',
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#ffffff',
        },
      });
    }

    // Update sources
    const boundarySrc = map.getSource('analysis-boundary') as maplibregl.GeoJSONSource | undefined;
    if (boundarySrc && r?.boundaryGeoJson) {
      boundarySrc.setData({ type: 'FeatureCollection', features: [r.boundaryGeoJson] });
    }

    const existingSrc = map.getSource('existing-tree-zones') as maplibregl.GeoJSONSource | undefined;
    if (existingSrc) {
      const existingZones = s.showExistingTrees ? r?.treeIntelligence?.existingTreeZones ?? [] : [];
      existingSrc.setData({
        type: 'FeatureCollection',
        features: existingZones.map((z) => ({
          type: 'Feature',
          properties: {
            id: z.id,
            label: z.label,
            areaHectares: z.areaHectares,
            estimatedTrees: z.estimatedTrees,
          },
          geometry: z.geometry,
        })),
      });
    }

    const zonesSrc = map.getSource('planting-zones') as maplibregl.GeoJSONSource | undefined;
    if (zonesSrc) {
      const zones = s.showPlantingZones ? r?.actionPlaybook?.whereToDoIt?.zones ?? [] : [];
      zonesSrc.setData({
        type: 'FeatureCollection',
        features: zones.map((z) => ({
          type: 'Feature',
          properties: {
            id: z.id,
            label: z.label,
            areaHectares: z.areaHectares,
            estimatedTrees: z.estimatedTrees,
            recommendedTrees: (z.recommendedTrees ?? []).join(', '),
            rationale: z.rationale,
            selected: z.id === s.selectedZoneId,
          },
          geometry: z.geometry,
        })),
      });
    }

    const windSrc = map.getSource('wind-vectors') as maplibregl.GeoJSONSource | undefined;
    if (windSrc) {
      const vectors = s.showWindAndPlumes ? r?.windVectors ?? [] : [];
      windSrc.setData({
        type: 'FeatureCollection',
        features: vectors.map((v) => ({
          type: 'Feature',
          properties: { speedKmh: v.speedKmh },
          geometry: {
            type: 'LineString',
            coordinates: [
              [v.fromLon, v.fromLat],
              [v.toLon, v.toLat],
            ],
          },
        })),
      });
    }

    const fireSrc = map.getSource('fire-hotspots') as maplibregl.GeoJSONSource | undefined;
    if (fireSrc) {
      const fires = s.showWindAndPlumes ? r?.fireHotspots ?? [] : [];
      fireSrc.setData({
        type: 'FeatureCollection',
        features: fires.map((f) => ({
          type: 'Feature',
          properties: { source: f.source, distanceKm: f.distanceKm },
          geometry: { type: 'Point', coordinates: [f.lon, f.lat] },
        })),
      });
    }

    const coneSrc = map.getSource('smoke-trajectory-cone') as maplibregl.GeoJSONSource | undefined;
    if (coneSrc) {
      const cone = s.showWindAndPlumes ? r?.smokeTrajectory?.coneGeoJson : undefined;
      coneSrc.setData({
        type: 'FeatureCollection',
        features: cone ? [{ type: 'Feature', properties: {}, geometry: cone }] : [],
      });
    }

    const routeSrc = map.getSource('commute-routes') as maplibregl.GeoJSONSource | undefined;
    if (routeSrc) {
      routeSrc.setData({
        type: 'FeatureCollection',
        features: (s.commuteRoutes ?? []).map((rt) => ({
          type: 'Feature',
          properties: { id: rt.id, isCleanest: rt.isCleanest },
          geometry: rt.geometry,
        })),
      });
    }

    const sensorSrc = map.getSource('ground-sensors') as maplibregl.GeoJSONSource | undefined;
    if (sensorSrc) {
      const sensors = s.showGroundSensors ? r?.groundSensors ?? [] : [];
      sensorSrc.setData({
        type: 'FeatureCollection',
        features: sensors.map((st) => ({
          type: 'Feature',
          properties: {
            name: st.name,
            usAqi: st.usAqi,
            pm25: st.pm25,
            provider: st.provider,
            distanceKm: st.distanceKm,
            sensorType: st.sensorType,
          },
          geometry: { type: 'Point', coordinates: [st.lon, st.lat] },
        })),
      });
    }

    const siteSrc = map.getSource('vulnerable-sites') as maplibregl.GeoJSONSource | undefined;
    if (siteSrc) {
      const sites = s.showVulnerableSites ? r?.vulnerableSites ?? [] : [];
      siteSrc.setData({
        type: 'FeatureCollection',
        features: sites.map((vs) => ({
          type: 'Feature',
          properties: { name: vs.name, kind: vs.kind, priorityNote: vs.priorityNote },
          geometry: { type: 'Point', coordinates: [vs.lon, vs.lat] },
        })),
      });
    }

    const treeLogSrc = map.getSource('community-trees') as maplibregl.GeoJSONSource | undefined;
    if (treeLogSrc) {
      treeLogSrc.setData({
        type: 'FeatureCollection',
        features: (s.treePlantings ?? []).map((t) => ({
          type: 'Feature',
          properties: {
            speciesName: t.speciesName,
            treeCount: t.treeCount,
            survivalPercent: t.survivalPercent,
            plantedBy: t.plantedBy,
          },
          geometry: { type: 'Point', coordinates: [t.lon, t.lat] },
        })),
      });
    }

    const drawSrc = map.getSource('drawn-polygon-preview') as maplibregl.GeoJSONSource | undefined;
    if (drawSrc) {
      const verts = s.drawnVertices;
      const features: GeoJSON.Feature[] = verts.map((v) => ({
        type: 'Feature',
        properties: {},
        geometry: { type: 'Point', coordinates: v },
      }));
      if (verts.length >= 2) {
        features.push({
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: verts.length >= 3 ? [...verts, verts[0]!] : verts,
          },
        });
      }
      drawSrc.setData({ type: 'FeatureCollection', features });
    }
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    appliedStyleKeyRef.current = `${theme}:${mapMode}`;
    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: resolveMapStyle(theme, mapMode),
      center: [selectedLocation.lon, selectedLocation.lat],
      zoom: 10.6,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

    map.on('style.load', () => {
      syncMapData();
    });

    map.on('click', 'existing-tree-zones-fill', (e) => {
      if (useAetherStore.getState().isDrawingPolygon) return;
      const feat = e.features?.[0];
      if (!feat) return;
      const props = feat.properties as {
        label?: string;
        areaHectares?: number;
        estimatedTrees?: number;
      };
      new maplibregl.Popup({ closeButton: true, maxWidth: '250px' })
        .setLngLat(e.lngLat)
        .setHTML(
          `<div style="font-size:12px;line-height:1.45;">
            <div style="font-weight:600;color:#2b6a53;">Existing Trees: ${props.label ?? 'Canopy'}</div>
            <div style="margin-top:3px;font-variant-numeric:tabular-nums;">~${Number(props.estimatedTrees ?? 0).toLocaleString()} trees · ${props.areaHectares ?? 0} ha</div>
          </div>`
        )
        .addTo(map);
    });

    map.on('click', 'planting-zones-fill', (e) => {
      if (useAetherStore.getState().isDrawingPolygon) return;
      const feat = e.features?.[0];
      if (!feat) return;
      const props = feat.properties as {
        id?: string;
        label?: string;
        areaHectares?: number;
        estimatedTrees?: number;
        recommendedTrees?: string;
        rationale?: string;
      };
      if (props.id) setSelectedZoneId(props.id);
      new maplibregl.Popup({ closeButton: true, maxWidth: '275px' })
        .setLngLat(e.lngLat)
        .setHTML(
          `<div style="font-size:12px;line-height:1.45;">
            <div style="font-weight:600;color:#b86b35;">${props.label ?? 'Expansion Zone'}</div>
            <div style="margin-top:2px;font-variant-numeric:tabular-nums;">Add ~${Number(props.estimatedTrees ?? 0).toLocaleString()} trees · ${props.areaHectares ?? 0} ha</div>
            <div style="margin-top:4px;"><strong>Plant:</strong> ${props.recommendedTrees ?? 'Native trees'}</div>
            <div style="margin-top:4px;opacity:0.8;">${props.rationale ?? ''}</div>
          </div>`
        )
        .addTo(map);
    });

    map.on('click', 'ground-sensors-circle', (e) => {
      const feat = e.features?.[0];
      if (!feat) return;
      const props = feat.properties as {
        name?: string;
        usAqi?: number;
        pm25?: number;
        provider?: string;
        distanceKm?: number;
      };
      new maplibregl.Popup({ closeButton: true, maxWidth: '240px' })
        .setLngLat(e.lngLat)
        .setHTML(
          `<div style="font-size:12px;line-height:1.45;">
            <div style="font-weight:600;color:#2563eb;">${props.name ?? 'Sensor'}</div>
            <div style="margin-top:2px;font-variant-numeric:tabular-nums;">AQI: <strong>${props.usAqi ?? '-'}</strong> · PM2.5: ${props.pm25 ?? '-'} µg/m³</div>
            <div style="margin-top:2px;opacity:0.75;">${props.distanceKm ?? 0} km away · ${props.provider ?? ''}</div>
          </div>`
        )
        .addTo(map);
    });

    map.on('click', 'vulnerable-sites-circle', (e) => {
      const feat = e.features?.[0];
      if (!feat) return;
      const props = feat.properties as { name?: string; kind?: string; priorityNote?: string };
      new maplibregl.Popup({ closeButton: true, maxWidth: '240px' })
        .setLngLat(e.lngLat)
        .setHTML(
          `<div style="font-size:12px;line-height:1.45;">
            <div style="font-weight:600;color:#b45309;">${props.name ?? 'Civic Site'}</div>
            <div style="text-transform:capitalize;opacity:0.85;">${props.kind ?? ''}</div>
            <div style="margin-top:3px;">${props.priorityNote ?? ''}</div>
          </div>`
        )
        .addTo(map);
    });

    map.on('click', (e) => {
      const state = useAetherStore.getState();
      if (state.isDrawingPolygon) {
        addDrawnVertex([e.lngLat.lng, e.lngLat.lat]);
        return;
      }

      const interactiveLayers = [
        'planting-zones-fill',
        'existing-tree-zones-fill',
        'ground-sensors-circle',
        'vulnerable-sites-circle',
      ].filter((id) => Boolean(map.getLayer(id)));

      const features =
        interactiveLayers.length > 0
          ? map.queryRenderedFeatures(e.point, { layers: interactiveLayers })
          : [];
      if (features.length > 0) return;

      void analyzeCoordinates({
        name: `Pin (${e.lngLat.lat.toFixed(2)}, ${e.lngLat.lng.toFixed(2)})`,
        displayName: `${e.lngLat.lat.toFixed(3)}°, ${e.lngLat.lng.toFixed(3)}°`,
        lat: e.lngLat.lat,
        lon: e.lngLat.lng,
      });
    });

    mapRef.current = map;

    return () => {
      markerRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const nextKey = `${theme}:${mapMode}`;
    if (!map || appliedStyleKeyRef.current === nextKey) return;
    appliedStyleKeyRef.current = nextKey;
    map.setStyle(resolveMapStyle(theme, mapMode));
  }, [theme, mapMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const targetLon = report?.location.lon ?? selectedLocation.lon;
    const targetLat = report?.location.lat ?? selectedLocation.lat;

    const selectedZone = report?.actionPlaybook.whereToDoIt.zones.find(
      (z) => z.id === selectedZoneId
    );
    const firstCoord = selectedZone?.geometry.coordinates[0]?.[0];

    if (!isDrawingPolygon) {
      map.flyTo({
        center: firstCoord ? [firstCoord[0]!, firstCoord[1]!] : [targetLon, targetLat],
        zoom: selectedZone ? 12.2 : report && report.radiusKm >= 12 ? 9.6 : 10.8,
        duration: 800,
      });
    }

    markerRef.current?.remove();
    const el = document.createElement('div');
    const colorHex = report?.currentAqi.colorHex ?? '#2b6a53';
    const aqiText = report ? String(report.currentAqi.usAqi) : '…';
    const bg = theme === 'dark' ? '#1d1b18' : '#ffffff';
    const fg = theme === 'dark' ? '#f2efe9' : '#1c1b18';
    el.innerHTML = `<div style="background:${bg};color:${fg};border:2.5px solid ${colorHex};box-shadow:0 8px 20px rgba(0,0,0,0.22);" class="flex h-11 w-11 items-center justify-center rounded-full font-mono text-xs font-bold tabular-nums">${aqiText}</div>`;
    markerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat([targetLon, targetLat])
      .addTo(map);

    if (map.isStyleLoaded()) {
      syncMapData();
      return;
    }
    map.once('style.load', syncMapData);
    return () => {
      map.off('style.load', syncMapData);
    };
  }, [
    theme,
    report,
    selectedLocation,
    selectedZoneId,
    showExistingTrees,
    showPlantingZones,
    showGroundSensors,
    showWindAndPlumes,
    showVulnerableSites,
    isDrawingPolygon,
    drawnVertices,
    treePlantings,
    commuteRoutes,
    syncMapData,
  ]);

  return (
    <div className="relative h-[340px] w-full overflow-hidden rounded-2xl border border-[#e3dfd4] bg-[#efece4] shadow-sm dark:border-[#332f29] dark:bg-[#1d1b18] sm:h-[400px] lg:h-full lg:rounded-none lg:border-y-0 lg:border-l-0 lg:border-r lg:border-[#e3dfd4] dark:lg:border-[#332f29]">
      <div
        ref={mapContainerRef}
        className={`h-full w-full ${isDrawingPolygon ? 'cursor-crosshair' : ''}`}
      />

      {/* Top Layer & Drawing Controls */}
      <div className="pointer-events-none absolute left-3.5 right-14 top-3.5 flex flex-wrap items-center gap-1.5">
        {!isDrawingPolygon ? (
          <button
            type="button"
            onClick={startDrawingPolygon}
            className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-[#e3dfd4] bg-white/94 px-3 py-1.5 text-xs font-medium text-[#1c1b18] shadow-sm backdrop-blur-md transition hover:border-[#b86b35] dark:border-[#332f29] dark:bg-[#1d1b18]/94 dark:text-[#f2efe9]"
          >
            <PenTool className="h-3.5 w-3.5 text-[#b86b35]" />
            <span>Draw Area</span>
          </button>
        ) : (
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-[#b86b35] bg-[#fdf5ee] px-3 py-1 text-xs font-medium text-[#9a5223] shadow-md dark:bg-[#332319] dark:text-[#f0b48a]">
            <span>Click map ({drawnVertices.length} pts)</span>
            <button
              type="button"
              onClick={() => void finishDrawingPolygon()}
              className="inline-flex items-center gap-0.5 rounded-full bg-[#2b6a53] px-2 py-0.5 text-[11px] text-white"
            >
              <Check className="h-3 w-3" /> Analyze
            </button>
            <button
              type="button"
              onClick={cancelDrawingPolygon}
              aria-label="Cancel drawing"
              className="rounded-full p-0.5 hover:bg-black/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={toggleMapMode}
          className={`pointer-events-auto flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-medium shadow-sm backdrop-blur-md transition ${
            mapMode === 'satellite'
              ? 'border-[#2b6a53] bg-[#2b6a53] text-white'
              : 'border-[#e3dfd4] bg-white/94 text-[#1c1b18] dark:border-[#332f29] dark:bg-[#1d1b18]/94 dark:text-[#f2efe9]'
          }`}
        >
          <Satellite className="h-3 w-3" />
          <span>{mapMode === 'satellite' ? LANGUAGES[language].map.satelliteOn : LANGUAGES[language].map.satellite}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowExistingTrees(!showExistingTrees)}
          className={`pointer-events-auto flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-medium shadow-sm backdrop-blur-md transition ${
            showExistingTrees
              ? 'border-[#2b6a53]/40 bg-[#eaf2ee]/95 text-[#225442] dark:border-[#5ca98b]/40 dark:bg-[#20342c]/95 dark:text-[#9bd4bc]'
              : 'border-[#e3dfd4] bg-white/92 text-[#5f5a52] dark:border-[#332f29] dark:bg-[#1d1b18]/92 dark:text-[#b9b2a6]'
          }`}
        >
          <Trees className="h-3 w-3" />
          <span>{LANGUAGES[language].map.existingTrees}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowPlantingZones(!showPlantingZones)}
          className={`pointer-events-auto flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-medium shadow-sm backdrop-blur-md transition ${
            showPlantingZones
              ? 'border-[#b86b35]/45 bg-[#fdf5ee]/95 text-[#9a5223] dark:border-[#d98752]/45 dark:bg-[#332319]/95 dark:text-[#f0b48a]'
              : 'border-[#e3dfd4] bg-white/92 text-[#5f5a52] dark:border-[#332f29] dark:bg-[#1d1b18]/92 dark:text-[#b9b2a6]'
          }`}
        >
          <Sprout className="h-3 w-3" />
          <span>{LANGUAGES[language].map.addTreesHere}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowGroundSensors(!showGroundSensors)}
          className={`pointer-events-auto flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-medium shadow-sm backdrop-blur-md transition ${
            showGroundSensors
              ? 'border-blue-500/40 bg-blue-50/95 text-blue-800 dark:border-blue-400/40 dark:bg-blue-950/90 dark:text-blue-200'
              : 'border-[#e3dfd4] bg-white/92 text-[#5f5a52] dark:border-[#332f29] dark:bg-[#1d1b18]/92 dark:text-[#b9b2a6]'
          }`}
        >
          <Radio className="h-3 w-3" />
          <span>{LANGUAGES[language].map.sensors}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowVulnerableSites(!showVulnerableSites)}
          className={`pointer-events-auto flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-medium shadow-sm backdrop-blur-md transition ${
            showVulnerableSites
              ? 'border-amber-500/40 bg-amber-50/95 text-amber-800 dark:border-amber-400/40 dark:bg-amber-950/90 dark:text-amber-200'
              : 'border-[#e3dfd4] bg-white/92 text-[#5f5a52] dark:border-[#332f29] dark:bg-[#1d1b18]/92 dark:text-[#b9b2a6]'
          }`}
        >
          <School className="h-3 w-3" />
          <span>{LANGUAGES[language].map.schools}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowWindAndPlumes(!showWindAndPlumes)}
          className={`pointer-events-auto flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-medium shadow-sm backdrop-blur-md transition ${
            showWindAndPlumes
              ? 'border-slate-400/50 bg-white/95 text-[#1c1b18] dark:border-slate-500/50 dark:bg-[#27241f]/95 dark:text-[#f2efe9]'
              : 'border-[#e3dfd4] bg-white/92 text-[#5f5a52] dark:border-[#332f29] dark:bg-[#1d1b18]/92 dark:text-[#b9b2a6]'
          }`}
        >
          <Wind className="h-3 w-3" />
          <span>{LANGUAGES[language].map.wind}</span>
        </button>
      </div>

      {/* Bottom Legend & Wind */}
      <div className="pointer-events-none absolute bottom-3.5 left-3.5 flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2.5 rounded-full border border-[#e3dfd4] bg-white/92 px-3 py-1.5 text-[10px] font-medium text-[#1c1b18] shadow-sm backdrop-blur-md dark:border-[#332f29] dark:bg-[#1d1b18]/92 dark:text-[#f2efe9]">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-[#2b6a53]" /> Canopy
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm border border-dashed border-[#b86b35] bg-[#b86b35]/40" /> Add Trees
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-blue-500" /> Sensors
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-500" /> Schools/Hospitals
          </span>
        </div>

        {report && (
          <div className="rounded-2xl border border-[#e3dfd4] bg-white/92 px-3.5 py-2 text-xs text-[#1c1b18] shadow-sm backdrop-blur-md dark:border-[#332f29] dark:bg-[#1d1b18]/92 dark:text-[#f2efe9]">
            <div className="flex items-center gap-2 font-medium">
              <Wind className="h-3.5 w-3.5 text-[#2b6a53] dark:text-[#5ca98b]" />
              <span className="tabular-nums">
                Wind from {report.otherDetails.weather.windCardinal} ·{' '}
                {report.otherDetails.weather.windSpeedKmh} km/h
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-[#5f5a52] tabular-nums dark:text-[#b9b2a6]">
              {report.treeIntelligence.analysisAreaKm2} km² {report.isCustomPolygon ? '(drawn)' : 'airshed'} ·{' '}
              {(report.fireHotspots ?? []).length > 0
                ? 'Upwind plume detected'
                : `Inversion: ${report.otherDetails.inversionRisk}`}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
