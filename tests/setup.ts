import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Mock ResizeObserver for Recharts ResponsiveContainer in jsdom
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

global.ResizeObserver = ResizeObserverMock;

// Mock maplibre-gl in jsdom where WebGL is unavailable
vi.mock('maplibre-gl', () => ({
  default: {
    Map: vi.fn(() => ({
      addControl: vi.fn(),
      on: vi.fn(),
      once: vi.fn(),
      off: vi.fn(),
      setStyle: vi.fn(),
      flyTo: vi.fn(),
      isStyleLoaded: vi.fn(() => true),
      getStyle: vi.fn(() => ({ version: 8, sources: {}, layers: [] })),
      addSource: vi.fn(),
      addLayer: vi.fn(),
      getSource: vi.fn(),
      getLayer: vi.fn(),
      remove: vi.fn(),
      getCanvas: vi.fn(() => ({ style: {} })),
      queryRenderedFeatures: vi.fn(() => []),
    })),
    NavigationControl: vi.fn(),
    AttributionControl: vi.fn(),
    Marker: vi.fn(() => ({ setLngLat: vi.fn(() => ({ addTo: vi.fn() })), remove: vi.fn() })),
    Popup: vi.fn(() => ({ setLngLat: vi.fn(() => ({ setHTML: vi.fn(() => ({ addTo: vi.fn() })) })) })),
  },
}));
