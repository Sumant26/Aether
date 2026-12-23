'use client';

import { useCallback, useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import {
  Check,
  PenTool,
  Radio,
  Satellite,
  School,
  Sparkles,
  Sprout,
  Trees,
  Wind,
  X,
} from 'lucide-react';
import {
  buildCurvedWindStreamlines,
  createWindChevronImageData,
} from '@/lib/geo/windStreamlines';
import { computePostPlantingMapProjection } from '@/lib/science/treeModel';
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

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function AirQualityMap() {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const windCanvasRef = useRef<HTMLCanvasElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const appliedStyleKeyRef = useRef<string>('light:street');

  const {
    theme,
    mapMode,
    language,
    toggleMapMode,
    report,
    loading,
    selectedLocation,
    selectedZoneId,
    showExistingTrees,
    showPlantingZones,
    showGroundSensors,
    showWindAndPlumes,
    showVulnerableSites,
    previewAfterPlanting,
    simulation,
    isDrawingPolygon,
    drawnVertices,
    treePlantings,
    commuteRoutes,
    setShowExistingTrees,
    setShowPlantingZones,
    setShowGroundSensors,
    setShowWindAndPlumes,
    setShowVulnerableSites,
    setPreviewAfterPlanting,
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

    // 3. Add-trees & gardens expansion zones
    const gardenFillExpr = s.previewAfterPlanting
      ? [
          'case',
          ['==', ['get', 'selected'], true],
          '#10b981',
          s.theme === 'dark' ? '#5ca98b' : '#2b6a53',
        ]
      : [
          'case',
          ['==', ['get', 'selected'], true],
          '#d98752',
          ['==', ['get', 'zoneType'], 'community-garden'],
          '#2e8b57',
          '#b86b35',
        ];
    const gardenOpacityExpr = s.previewAfterPlanting
      ? ['case', ['==', ['get', 'selected'], true], 0.56, 0.38]
      : ['case', ['==', ['get', 'selected'], true], 0.44, 0.24];
    const gardenOutlineExpr = s.previewAfterPlanting
      ? s.theme === 'dark'
        ? '#7ec4a7'
        : '#1f523f'
      : ['case', ['==', ['get', 'zoneType'], 'community-garden'], '#2e8b57', '#d98752'];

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
          'fill-color': gardenFillExpr as maplibregl.ExpressionSpecification,
          'fill-opacity': gardenOpacityExpr as maplibregl.ExpressionSpecification,
        },
      });
      map.addLayer({
        id: 'planting-zones-outline',
        type: 'line',
        source: 'planting-zones',
        paint: {
          'line-color': gardenOutlineExpr as maplibregl.ExpressionSpecification,
          'line-width': 2,
          'line-dasharray': [3, 2],
        },
      });
    } else if (typeof map.setPaintProperty === 'function') {
      if (map.getLayer('planting-zones-fill')) {
        map.setPaintProperty('planting-zones-fill', 'fill-color', gardenFillExpr);
        map.setPaintProperty('planting-zones-fill', 'fill-opacity', gardenOpacityExpr);
      }
      if (map.getLayer('planting-zones-outline')) {
        map.setPaintProperty('planting-zones-outline', 'line-color', gardenOutlineExpr);
      }
    }

    const isDarkOrSat = s.theme === 'dark' || s.mapMode === 'satellite';
    const hasIncomingPlume = Boolean(r?.smokeTrajectory?.hasIncomingPlume);
    const windPrimaryColor = hasIncomingPlume
      ? isDarkOrSat
        ? '#fbbf24'
        : '#c25e1a'
      : isDarkOrSat
        ? '#7dd3fc'
        : '#1e6f82';
    const windGlowColor = hasIncomingPlume
      ? isDarkOrSat
        ? '#f59e0b'
        : '#d97706'
      : isDarkOrSat
        ? '#38bdf8'
        : '#0e7490';

    if (
      typeof map.hasImage === 'function' &&
      typeof map.addImage === 'function' &&
      !map.hasImage('wind-chevron')
    ) {
      const chevronImg = createWindChevronImageData(32);
      if (chevronImg) {
        map.addImage('wind-chevron', chevronImg, { sdf: true });
      }
    }

    // 4. Wind vectors & fire/smoke plumes
    if (!map.getSource('wind-vectors')) {
      map.addSource('wind-vectors', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'wind-vectors-glow',
        type: 'line',
        source: 'wind-vectors',
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': windGlowColor,
          'line-width': 6,
          'line-opacity': isDarkOrSat ? 0.2 : 0.14,
          'line-blur': 2.5,
        },
      });
      map.addLayer({
        id: 'wind-vectors-line',
        type: 'line',
        source: 'wind-vectors',
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': windPrimaryColor,
          'line-width': 1.8,
          'line-opacity': isDarkOrSat ? 0.62 : 0.52,
          'line-dasharray': [2.5, 2],
        },
      });
    } else if (typeof map.setPaintProperty === 'function') {
      if (map.getLayer('wind-vectors-glow')) {
        map.setPaintProperty('wind-vectors-glow', 'line-color', windGlowColor);
        map.setPaintProperty('wind-vectors-glow', 'line-opacity', isDarkOrSat ? 0.2 : 0.14);
      }
      if (map.getLayer('wind-vectors-line')) {
        map.setPaintProperty('wind-vectors-line', 'line-color', windPrimaryColor);
        map.setPaintProperty('wind-vectors-line', 'line-opacity', isDarkOrSat ? 0.62 : 0.52);
      }
    }

    if (!map.getSource('wind-vector-arrows')) {
      map.addSource('wind-vector-arrows', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'wind-vectors-arrows',
        type: 'symbol',
        source: 'wind-vector-arrows',
        layout: {
          'icon-image': 'wind-chevron',
          'icon-size': 0.52,
          'icon-rotate': ['get', 'directionDeg'],
          'icon-rotation-alignment': 'map',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
        paint: {
          'icon-color': windPrimaryColor,
          'icon-opacity': isDarkOrSat ? 0.88 : 0.78,
        },
      });
    } else if (typeof map.setPaintProperty === 'function' && map.getLayer('wind-vectors-arrows')) {
      map.setPaintProperty('wind-vectors-arrows', 'icon-color', windPrimaryColor);
      map.setPaintProperty('wind-vectors-arrows', 'icon-opacity', isDarkOrSat ? 0.88 : 0.78);
    }

    if (!map.getSource('fire-hotspots')) {
      map.addSource('fire-hotspots', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'fire-hotspots-halo',
        type: 'circle',
        source: 'fire-hotspots',
        paint: {
          'circle-radius': 15,
          'circle-color': '#ef4444',
          'circle-opacity': 0.2,
        },
      });
      map.addLayer({
        id: 'fire-hotspots-circle',
        type: 'circle',
        source: 'fire-hotspots',
        paint: {
          'circle-radius': 7.5,
          'circle-color': '#d9534f',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
          'circle-opacity': 0.9,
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

    // 5. Ground sensors (AQI-colored badges + numeric labels)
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
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 8.5, 13, 12.5],
          'circle-color': [
            'step',
            ['coalesce', ['get', 'usAqi'], 0],
            '#2b6a53',
            51,
            '#d99b26',
            101,
            '#d66d32',
            151,
            '#b93848',
            201,
            '#7b2d5a',
          ],
          'circle-stroke-width': 2,
          'circle-stroke-color': s.theme === 'dark' ? '#1d1b18' : '#ffffff',
          'circle-opacity': 0.94,
        },
      });
      map.addLayer({
        id: 'ground-sensors-label',
        type: 'symbol',
        source: 'ground-sensors',
        layout: {
          'text-field': ['to-string', ['coalesce', ['get', 'usAqi'], '']],
          'text-size': 9.5,
          'text-font': ['Noto Sans Bold', 'Open Sans Bold', 'Arial Unicode MS Bold'],
          'text-allow-overlap': true,
          'text-ignore-placement': true,
        },
        paint: {
          'text-color': '#ffffff',
        },
      });
    } else if (typeof map.setPaintProperty === 'function' && map.getLayer('ground-sensors-circle')) {
      map.setPaintProperty(
        'ground-sensors-circle',
        'circle-stroke-color',
        s.theme === 'dark' ? '#1d1b18' : '#ffffff'
      );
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
            zoneType: z.zoneType,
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
    const windArrowSrc = map.getSource('wind-vector-arrows') as maplibregl.GeoJSONSource | undefined;
    const vectors = s.showWindAndPlumes ? r?.windVectors ?? [] : [];
    const streamlines = buildCurvedWindStreamlines(vectors);
    if (windSrc) {
      windSrc.setData(streamlines.lines);
    }
    if (windArrowSrc) {
      windArrowSrc.setData(streamlines.arrows);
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

    const pointerLayers = [
      'existing-tree-zones-fill',
      'planting-zones-fill',
      'ground-sensors-circle',
      'vulnerable-sites-circle',
    ];
    for (const layerId of pointerLayers) {
      map.on('mouseenter', layerId, () => {
        if (!useAetherStore.getState().isDrawingPolygon) {
          map.getCanvas().style.cursor = 'pointer';
        }
      });
      map.on('mouseleave', layerId, () => {
        map.getCanvas().style.cursor = '';
      });
    }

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
        name: '',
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

    const isReportSynced = Boolean(
      report &&
        !loading &&
        Math.abs(report.location.lat - selectedLocation.lat) < 0.02 &&
        Math.abs(report.location.lon - selectedLocation.lon) < 0.02
    );

    const targetLon = isReportSynced ? report!.location.lon : selectedLocation.lon;
    const targetLat = isReportSynced ? report!.location.lat : selectedLocation.lat;

    const selectedZone = isReportSynced
      ? report?.actionPlaybook.whereToDoIt.zones.find((z) => z.id === selectedZoneId)
      : undefined;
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
    const activeReport = isReportSynced ? report : null;
    const postPlanting = activeReport
      ? computePostPlantingMapProjection(activeReport, simulation)
      : null;
    const showingProjected = Boolean(previewAfterPlanting && postPlanting);

    const colorHex = showingProjected
      ? postPlanting!.projectedAqiTreesOnlyColor
      : activeReport?.currentAqi.colorHex ?? '#2b6a53';
    const aqiValue = showingProjected
      ? postPlanting!.projectedAqiTreesOnly
      : activeReport?.currentAqi.usAqi ?? 0;
    const aqiText = activeReport ? String(aqiValue) : '…';
    const pinLabel = activeReport
      ? showingProjected
        ? `${activeReport.location.name} (After Trees)`
        : activeReport.location.name
      : selectedLocation.name || 'Resolving…';
    const bg = theme === 'dark' ? '#1d1b18' : '#ffffff';
    const fg = theme === 'dark' ? '#f2efe9' : '#1c1b18';
    const borderCol = theme === 'dark' ? '#332f29' : '#e3dfd4';
    const pulseRing =
      activeReport && aqiValue > 100
        ? `<span style="border:2px solid ${colorHex};" class="animate-aether-pulse pointer-events-none absolute inset-0 rounded-full"></span>`
        : '';

    el.innerHTML = `<div class="flex cursor-pointer flex-col items-center">
      <div class="relative flex h-11 w-11 items-center justify-center">
        ${pulseRing}
        <div style="background:${bg};color:${fg};border:2.5px solid ${colorHex};box-shadow:0 8px 22px rgba(0,0,0,0.26);" class="relative flex h-11 w-11 items-center justify-center rounded-full font-mono text-xs font-bold tabular-nums">${aqiText}</div>
      </div>
      <div style="background:${bg};color:${fg};border:1px solid ${borderCol};box-shadow:0 4px 12px rgba(0,0,0,0.16);" class="mt-1 max-w-[195px] truncate rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-tight">${escapeHtml(pinLabel)}${activeReport ? ` · ${aqiValue} AQI${showingProjected && postPlanting ? ` · ${postPlanting.projectedCanopyPercent}% cover` : ''}` : ''}</div>
    </div>`;

    if (activeReport) {
      el.addEventListener('click', (evt) => {
        evt.stopPropagation();
        const postHtml = postPlanting
          ? `<div style="margin-top:5px;padding-top:5px;border-top:1px solid rgba(128,128,128,0.25);font-size:11px;">
              <strong>If ${postPlanting.treesPlanted.toLocaleString()} trees planted:</strong><br/>
              AQI: <strong>${postPlanting.currentUsAqi} → ${postPlanting.projectedAqiTreesOnly}</strong> (Full plan: ${postPlanting.projectedAqiFullPlan})<br/>
              Tree cover: <strong>${postPlanting.currentCanopyPercent}% → ${postPlanting.projectedCanopyPercent}%</strong>
            </div>`
          : '';
        new maplibregl.Popup({ closeButton: true, maxWidth: '280px', offset: 18 })
          .setLngLat([targetLon, targetLat])
          .setHTML(
            `<div style="font-size:12px;line-height:1.45;">
              <div style="font-weight:700;">${escapeHtml(activeReport.location.displayName)}</div>
              <div style="margin-top:3px;display:flex;align-items:center;gap:6px;">
                <span style="display:inline-block;padding:1px 7px;border-radius:999px;background:${activeReport.currentAqi.colorHex};color:#fff;font-weight:700;font-size:11px;">${activeReport.currentAqi.usAqi} US AQI</span>
                <span>${escapeHtml(activeReport.currentAqi.category)}</span>
              </div>
              <div style="margin-top:4px;font-variant-numeric:tabular-nums;opacity:0.85;">PM2.5: ${activeReport.currentAqi.pollutants.pm25} µg/m³ · Canopy: ${activeReport.treeIntelligence.canopyCoverPercent}%</div>
              ${postHtml}
            </div>`
          )
          .addTo(map);
      });
    }

    markerRef.current = new maplibregl.Marker({ element: el, anchor: 'center' })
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
    loading,
    selectedLocation,
    selectedZoneId,
    showExistingTrees,
    showPlantingZones,
    showGroundSensors,
    showWindAndPlumes,
    showVulnerableSites,
    previewAfterPlanting,
    simulation,
    isDrawingPolygon,
    drawnVertices,
    treePlantings,
    commuteRoutes,
    syncMapData,
  ]);

  // Animated flowing wind particle streamlines overlay
  useEffect(() => {
    const canvas = windCanvasRef.current;
    const container = mapContainerRef.current;
    const map = mapRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = container.clientWidth || 0;
    let height = container.clientHeight || 0;

    const resizeCanvas = () => {
      width = container.clientWidth || 0;
      height = container.clientHeight || 0;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    if (!showWindAndPlumes || !report || prefersReducedMotion) {
      ctx.clearRect(0, 0, width, height);
      return;
    }

    const windSpeedKmh = Math.max(1, report.otherDetails.weather.windSpeedKmh);
    const flowBearingDeg = (report.otherDetails.weather.windDirectionDeg + 180) % 360;
    const baseRad = (flowBearingDeg * Math.PI) / 180;
    const isDarkOrSat = theme === 'dark' || mapMode === 'satellite';
    const hasPlume = Boolean(report.smokeTrajectory?.hasIncomingPlume);

    // Speed scaled smoothly from km/h so calm winds drift gently and gusts streak briskly
    const baseStepPx = 0.75 + Math.min(3.3, Math.sqrt(windSpeedKmh) * 0.55);
    const particleCount = 110;

    interface Particle {
      x: number;
      y: number;
      age: number;
      maxAge: number;
      speedScale: number;
      phase: number;
      isPlumeAccent: boolean;
    }

    const spawnParticle = (initial = false): Particle => {
      const maxAge = 55 + Math.random() * 55;
      return {
        x: Math.random() * Math.max(1, width),
        y: Math.random() * Math.max(1, height),
        age: initial ? Math.random() * maxAge : 0,
        maxAge,
        speedScale: 0.8 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        isPlumeAccent: hasPlume && Math.random() < 0.28,
      };
    };

    const particles: Particle[] = Array.from({ length: particleCount }, () =>
      spawnParticle(true)
    );

    let rafId = 0;
    let isMapMoving = false;
    let tick = 0;

    const handleMoveStart = () => {
      isMapMoving = true;
      ctx.clearRect(0, 0, width, height);
    };
    const handleMoveEnd = () => {
      isMapMoving = false;
    };

    if (map && typeof map.on === 'function') {
      map.on('movestart', handleMoveStart);
      map.on('moveend', handleMoveEnd);
    }

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            resizeCanvas();
          })
        : null;
    resizeObserver?.observe(container);

    const primaryRgb = isDarkOrSat ? '125, 211, 252' : '22, 110, 130';
    const plumeRgb = isDarkOrSat ? '251, 191, 36' : '194, 94, 26';

    const renderFrame = () => {
      rafId = window.requestAnimationFrame(renderFrame);
      if (document.hidden || isMapMoving || width < 10 || height < 10) return;

      tick += 0.018;

      // Fade existing trails cleanly to transparent without obscuring underlying map tiles
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.085)';
      ctx.fillRect(0, 0, width, height);

      ctx.globalCompositeOperation = 'source-over';
      ctx.lineCap = 'round';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        const prevX = p.x;
        const prevY = p.y;

        // Subtle spatial curl perturbation gives streamlines natural atmospheric curvature
        const wave =
          Math.sin(p.x * 0.011 + p.y * 0.009 + tick + p.phase) * 0.14 +
          Math.cos(p.y * 0.013 - tick * 0.7) * 0.06;
        const angle = baseRad + wave;
        const step = baseStepPx * p.speedScale;

        p.x += Math.sin(angle) * step;
        p.y -= Math.cos(angle) * step;
        p.age += 1;

        const outOfBounds = p.x < -12 || p.x > width + 12 || p.y < -12 || p.y > height + 12;
        if (outOfBounds || p.age >= p.maxAge) {
          particles[i] = spawnParticle(false);
          continue;
        }

        const lifeAlpha = Math.sin((p.age / p.maxAge) * Math.PI);
        const alpha = (isDarkOrSat ? 0.72 : 0.62) * lifeAlpha;
        const rgb = p.isPlumeAccent ? plumeRgb : primaryRgb;

        ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = p.isPlumeAccent ? 1.85 : 1.5;
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      if (map && typeof map.off === 'function') {
        map.off('movestart', handleMoveStart);
        map.off('moveend', handleMoveEnd);
      }
      ctx.clearRect(0, 0, width, height);
    };
  }, [showWindAndPlumes, report, theme, mapMode]);

  return (
    <div className="relative h-[340px] w-full overflow-hidden rounded-2xl border border-[#e3dfd4] bg-[#efece4] shadow-sm dark:border-[#332f29] dark:bg-[#1d1b18] sm:h-[400px] lg:h-full lg:rounded-none lg:border-y-0 lg:border-l-0 lg:border-r lg:border-[#e3dfd4] dark:lg:border-[#332f29]">
      <div
        ref={mapContainerRef}
        className={`h-full w-full ${isDrawingPolygon ? 'cursor-crosshair' : ''}`}
      />
      <canvas
        ref={windCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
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
          onClick={() => setPreviewAfterPlanting(!previewAfterPlanting)}
          className={`pointer-events-auto flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-medium shadow-sm backdrop-blur-md transition ${
            previewAfterPlanting
              ? 'border-emerald-600/50 bg-emerald-600 text-white dark:border-emerald-400/50 dark:bg-emerald-500 dark:text-[#141311]'
              : 'border-[#e3dfd4] bg-white/92 text-[#5f5a52] hover:border-emerald-600/40 dark:border-[#332f29] dark:bg-[#1d1b18]/92 dark:text-[#b9b2a6]'
          }`}
        >
          <Sparkles className="h-3 w-3" />
          <span>{previewAfterPlanting ? 'After Planting: ON' : 'After Planting'}</span>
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
              ? 'border-cyan-600/35 bg-cyan-50/95 text-cyan-900 dark:border-cyan-400/40 dark:bg-cyan-950/90 dark:text-cyan-200'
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
            <span className="h-2 w-2 rounded-sm border border-dashed border-[#2e8b57] bg-[#2e8b57]/40" /> Gardens
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-gradient-to-br from-[#2b6a53] via-[#d99b26] to-[#b93848]" /> Sensors (AQI)
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-500" /> Schools/Hospitals
          </span>
          {showWindAndPlumes && (
            <span className="flex items-center gap-1">
              <span className="h-0.5 w-3 rounded-full bg-[#1e6f82] dark:bg-sky-300" /> Wind
            </span>
          )}
          {showWindAndPlumes && (report?.fireHotspots?.length ?? 0) > 0 && (
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#d9534f]" /> Plume
            </span>
          )}
          {(commuteRoutes?.length ?? 0) > 0 && (
            <span className="flex items-center gap-1">
              <span className="h-0.5 w-3 rounded-full bg-emerald-500" /> Clean Route
            </span>
          )}
        </div>

        {(report || loading) && (
          <div className="max-w-[300px] rounded-2xl border border-[#e3dfd4] bg-white/94 px-3.5 py-2.5 text-xs text-[#1c1b18] shadow-sm backdrop-blur-md dark:border-[#332f29] dark:bg-[#1d1b18]/94 dark:text-[#f2efe9]">
            <div className="flex items-center justify-between gap-2 border-b border-[#ece8de] pb-1.5 dark:border-[#2c2823]">
              <span className="truncate font-semibold">
                {loading
                  ? selectedLocation.name || 'Resolving clicked location…'
                  : report?.location.displayName}
              </span>
              {report && !loading && (
                <span
                  className="shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums"
                  style={{ backgroundColor: report.currentAqi.colorHex }}
                >
                  {report.currentAqi.usAqi} AQI
                </span>
              )}
            </div>
            {report && (
              <>
                <div className="mt-1.5 flex items-center gap-2 font-medium">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-cyan-500/15 text-[#1e6f82] dark:bg-sky-400/15 dark:text-sky-300"
                  >
                    <svg
                      viewBox="0 0 16 16"
                      className="h-3.5 w-3.5 transition-transform duration-500"
                      style={{
                        transform: `rotate(${(report.otherDetails.weather.windDirectionDeg + 180) % 360}deg)`,
                      }}
                      fill="none"
                    >
                      <path
                        d="M8 13V3M8 3L4.5 6.5M8 3L11.5 6.5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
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
                {(() => {
                  const proj = computePostPlantingMapProjection(report, simulation);
                  return (
                    <div className="mt-2 rounded-xl border border-[#2b6a53]/25 bg-[#eaf2ee]/75 px-2.5 py-1.5 text-[11px] dark:border-[#5ca98b]/30 dark:bg-[#20342c]/75">
                      <div className="flex items-center justify-between gap-2 font-semibold text-[#225442] dark:text-[#9bd4bc]">
                        <span>If {proj.treesPlanted.toLocaleString()} trees planted:</span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#1c1b18] tabular-nums dark:text-[#f2efe9]">
                        <span>
                          AQI: {proj.currentUsAqi} →{' '}
                          <strong className="text-[#2b6a53] dark:text-[#7ec4a7]">
                            {proj.projectedAqiTreesOnly}
                          </strong>
                          {proj.projectedAqiFullPlan < proj.projectedAqiTreesOnly && (
                            <span className="text-[#8a8377]"> (Sim: {proj.projectedAqiFullPlan})</span>
                          )}
                        </span>
                        <span>
                          Cover: {proj.currentCanopyPercent}% →{' '}
                          <strong className="text-[#2b6a53] dark:text-[#7ec4a7]">
                            {proj.projectedCanopyPercent}%
                          </strong>
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
