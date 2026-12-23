import { z } from 'zod';

export const geocodeQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(2, 'Search query must be at least 2 characters')
    .max(120, 'Search query is too long'),
});

export const analyzeQuerySchema = z.object({
  lat: z.coerce
    .number()
    .finite()
    .min(-85, 'Latitude must be >= -85')
    .max(85, 'Latitude must be <= 85'),
  lon: z.coerce
    .number()
    .finite()
    .min(-180, 'Longitude must be >= -180')
    .max(180, 'Longitude must be <= 180'),
  radiusKm: z.coerce
    .number()
    .finite()
    .min(1, 'Radius must be >= 1 km')
    .max(50, 'Radius must be <= 50 km')
    .default(5),
  name: z.string().trim().max(120).optional(),
  country: z.string().trim().max(80).optional(),
  countryCode: z
    .string()
    .trim()
    .length(2)
    .toUpperCase()
    .optional(),
  admin1: z.string().trim().max(100).optional(),
});

export const customPolygonSchema = z.object({
  type: z.literal('Polygon'),
  coordinates: z
    .array(
      z
        .array(z.tuple([z.number().min(-180).max(180), z.number().min(-85).max(85)]))
        .min(4)
        .max(200)
    )
    .min(1)
    .max(5),
});

export const analyzePostBodySchema = analyzeQuerySchema.extend({
  polygon: customPolygonSchema.optional(),
});

export const watchlistCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  displayName: z.string().trim().min(1).max(200),
  countryCode: z.string().trim().length(2).toUpperCase().optional(),
  lat: z.number().finite().min(-85).max(85),
  lon: z.number().finite().min(-180).max(180),
  alertThresholdAqi: z.number().int().min(25).max(400).default(100),
  lastUsAqi: z.number().int().min(0).max(500).optional(),
});

export const treePlantingCreateSchema = z.object({
  locationName: z.string().trim().min(1).max(120),
  speciesName: z.string().trim().min(2).max(120),
  treeCount: z.number().int().min(1).max(1_000_000_000),
  survivalPercent: z.number().int().min(0).max(100).default(100),
  plantedBy: z.string().trim().min(1).max(80).default('Community'),
  notes: z.string().trim().max(240).optional(),
  lat: z.number().finite().min(-85).max(85),
  lon: z.number().finite().min(-180).max(180),
});

export const treePlantingPatchSchema = z.object({
  id: z.string().trim().min(1).max(80),
  survivalPercent: z.number().int().min(0).max(100),
});

export const cleanRouteSchema = z.object({
  fromLat: z.number().finite().min(-85).max(85),
  fromLon: z.number().finite().min(-180).max(180),
  toLat: z.number().finite().min(-85).max(85),
  toLon: z.number().finite().min(-180).max(180),
  mode: z.enum(['foot', 'cycling']).default('foot'),
  baselinePm25: z.number().finite().min(1).max(1000).default(25),
});

export type GeocodeQueryInput = z.infer<typeof geocodeQuerySchema>;
export type AnalyzeQueryInput = z.infer<typeof analyzeQuerySchema>;
