import type { GeoLocation, LocationAnalysisReport } from '@/types/aether';
import { TtlLruCache } from '@/lib/cache/lruCache';
import { spatialRepository } from '@/db/repository';
import {
  computeCigarettesEquivalent,
  computeInversionRisk,
} from '@/lib/science/aqi';
import {
  classifyClimateZone,
  getBiomeSpeciesRecommendations,
} from '@/lib/science/climateAndSpecies';
import {
  buildHistoricalDriversAndActions,
  computeTrendSummary,
  projectFutureAqi,
  simulateInterventionSeries,
} from '@/lib/science/forecast';
import {
  buildActionPlaybook,
  inferSourceAttribution,
} from '@/lib/science/interventionEngine';
import { computeLocalAqiScales } from '@/lib/science/localAqiScales';
import {
  analyzeTreeCapacityAndRequirements,
  calculateOneTreeImpact,
} from '@/lib/science/treeModel';
import {
  buildAnalysisBoundary,
  buildCustomPolygonBoundary,
  generateExistingTreeZones,
  generatePriorityPlantingZones,
} from '@/lib/geo/spatialAnalysis';
import {
  fetchCurrentAirQualityFast,
  fetchGridCachedHistoricalArchive,
  fetchWeatherContext,
} from './airQuality';
import { fetchLocalEcologyObservations } from './biodiversity';
import { fetchWindVectorsAndSmokeHotspots } from './fireHotspots';
import { reverseGeocode } from './geocoding';
import { fetchGroundSensorStations } from './groundSensors';
import { fetchLiveCityPolicyAndCompanies } from './livePolicySearch';
import { getPolicyAndCompanyInitiatives } from './policyAndCompanies';
import { fetchSatelliteCanopySummary } from './satelliteCanopy';
import { enrichSpeciesWithPhotos } from './treeImagery';

const reportCache = new TtlLruCache<LocationAnalysisReport>({
  maxEntries: 300,
  defaultTtlMs: Number(process.env.CACHE_TTL_SECONDS ?? 900) * 1000,
});

export interface AnalyzeParams {
  lat: number;
  lon: number;
  radiusKm: number;
  phase?: 'fast' | 'complete';
  customPolygon?: GeoJSON.Polygon;
  locationOverride?: Partial<GeoLocation>;
}

export async function analyzeLocation(params: AnalyzeParams): Promise<LocationAnalysisReport> {
  const phase = params.phase ?? 'complete';
  const customBoundary = params.customPolygon
    ? buildCustomPolygonBoundary(params.customPolygon)
    : null;

  const roundedLat = Math.round((customBoundary?.centroidLat ?? params.lat) * 1000) / 1000;
  const roundedLon = Math.round((customBoundary?.centroidLon ?? params.lon) * 1000) / 1000;
  const radiusKm = customBoundary
    ? customBoundary.equivalentRadiusKm
    : Math.round(params.radiusKm * 10) / 10;

  const polygonHash = params.customPolygon
    ? `:poly:${JSON.stringify(params.customPolygon.coordinates).length}:${customBoundary!.areaKm2}`
    : '';
  const cacheKey = `v5:${phase}:${roundedLat}:${roundedLon}:${radiusKm}${polygonHash}`;
  const fullCacheKey = `v5:complete:${roundedLat}:${roundedLon}:${radiusKm}${polygonHash}`;

  // If complete report is already cached in L1, return it even for fast requests!
  if (phase === 'fast') {
    const alreadyComplete = reportCache.get(fullCacheKey);
    if (alreadyComplete) {
      return {
        ...alreadyComplete,
        otherDetails: {
          ...alreadyComplete.otherDetails,
          dataProvenance: { ...alreadyComplete.otherDetails.dataProvenance, cacheHit: true },
        },
      };
    }
  }

  const { value, cacheHit } = await reportCache.getOrCompute(cacheKey, async () => {
    if (!params.customPolygon && phase === 'complete') {
      const dbCached = await spatialRepository.findCachedAnalysis(
        fullCacheKey,
        roundedLat,
        roundedLon,
        radiusKm
      );
      if (dbCached) {
        return {
          ...dbCached,
          otherDetails: {
            ...dbCached.otherDetails,
            dataProvenance: {
              ...dbCached.otherDetails.dataProvenance,
              cacheHit: true,
            },
          },
        };
      }
    }

    const resolvedLocPromise = params.locationOverride?.name
      ? Promise.resolve<GeoLocation>({
          name: params.locationOverride.name,
          displayName: [
            params.locationOverride.name,
            params.locationOverride.admin1,
            params.locationOverride.country,
          ]
            .filter(Boolean)
            .join(', '),
          lat: roundedLat,
          lon: roundedLon,
          country: params.locationOverride.country,
          countryCode: params.locationOverride.countryCode,
          admin1: params.locationOverride.admin1,
          elevationMeters: params.locationOverride.elevationMeters,
          population: params.locationOverride.population,
        })
      : reverseGeocode(roundedLat, roundedLon);

    const estClimate = classifyClimateZone(roundedLat, 20, 800, 50);

    // SINGLE FLATTENED PARALLEL WAVE: no sequential provider waterfalls!
    const [
      locRes,
      weatherRes,
      fastAirRes,
      ecologyRes,
      satelliteRes,
    ] = await Promise.allSettled([
      resolvedLocPromise,
      fetchWeatherContext(roundedLat, roundedLon),
      fetchCurrentAirQualityFast(roundedLat, roundedLon, params.locationOverride?.countryCode),
      phase === 'complete'
        ? fetchLocalEcologyObservations({
            lat: roundedLat,
            lon: roundedLon,
            radiusKm,
            climateZone: estClimate,
          })
        : Promise.resolve(null),
      phase === 'complete'
        ? fetchSatelliteCanopySummary({
            lat: roundedLat,
            lon: roundedLon,
            radiusKm,
            canopyCoverPercent: 22,
            climateZone: estClimate,
          })
        : Promise.resolve(null),
    ]);

    const resolvedLoc: GeoLocation =
      locRes.status === 'fulfilled'
        ? locRes.value
        : {
            name: `Location (${roundedLat.toFixed(2)}, ${roundedLon.toFixed(2)})`,
            displayName: `${roundedLat.toFixed(3)}°, ${roundedLon.toFixed(3)}°`,
            lat: roundedLat,
            lon: roundedLon,
          };

    const weather =
      weatherRes.status === 'fulfilled'
        ? weatherRes.value
        : {
            temperatureC: 22,
            humidityPercent: 55,
            windSpeedKmh: 10,
            windDirectionDeg: 270,
            windCardinal: 'W',
            precipitationMm: 0,
          };

    const fastAir =
      fastAirRes.status === 'fulfilled'
        ? fastAirRes.value
        : await fetchCurrentAirQualityFast(roundedLat, roundedLon, resolvedLoc.countryCode);

    // Recompute local AQI scales accurately once resolvedLoc.countryCode is known
    const currentAqi = {
      ...fastAir.currentAqi,
      localScales: computeLocalAqiScales({
        pollutants: fastAir.currentAqi.pollutants,
        usEpaAqi: fastAir.currentAqi.usAqi,
        europeanEaqi: fastAir.currentAqi.europeanAqi,
        countryCode: resolvedLoc.countryCode,
      }),
    };

    const elevationMeters = resolvedLoc.elevationMeters ?? weather.elevationMeters ?? 50;
    const climateZone = classifyClimateZone(
      roundedLat,
      weather.temperatureC,
      weather.precipitationMm > 0 ? 1100 : 750,
      elevationMeters
    );

    const ecology =
      ecologyRes.status === 'fulfilled' && ecologyRes.value
        ? ecologyRes.value
        : {
            canopyCoverPercent: climateZone === 'Arid / Semi-Arid' ? 7 : 24,
            roadDensityScore: 0.5,
            roadAnchors: [],
            greenAnchors: [],
            vulnerableSites: [],
            observedSpecies: [],
            localTreePhotos: [],
            biodiversitySource:
              phase === 'fast'
                ? 'Biome Ecology Baseline (loading live GBIF...)'
                : 'Köppen-Geiger Biome Ecology Library',
            spatialSource:
              phase === 'fast'
                ? 'Turf.js Geodesic Analysis (loading OSM parks/schools...)'
                : 'Biome Canopy Baseline + Turf.js Geodesic Analysis',
          };

    const { recommended: rawRecommended, avoid } = getBiomeSpeciesRecommendations(
      climateZone,
      ecology.observedSpecies
    );

    // Phase 2 parallel enrichments (grid-cached CAMS archive, sensors, wind/fire cone, species photos, live city policies)
    const [histData, groundSensors, windAndFire, recommended, livePolicySettled] =
      await Promise.all([
        phase === 'complete'
          ? fetchGridCachedHistoricalArchive(roundedLat, roundedLon, currentAqi.pollutants)
          : Promise.resolve(fastAir.baselineHistory),
        fetchGroundSensorStations({
          lat: roundedLat,
          lon: roundedLon,
          radiusKm,
          baselinePm25: currentAqi.pollutants.pm25,
          locationName: resolvedLoc.name,
        }),
        phase === 'complete'
          ? fetchWindVectorsAndSmokeHotspots({
              lat: roundedLat,
              lon: roundedLon,
              radiusKm,
              windSpeedKmh: weather.windSpeedKmh,
              windDirectionDeg: weather.windDirectionDeg,
            })
          : Promise.resolve({
              windVectors: [],
              fireHotspots: [],
              smokeTrajectory: {
                hasIncomingPlume: false,
                arrivalSummary: 'Checking upwind fire & aerosol trajectory...',
              },
            }),
        phase === 'complete'
          ? enrichSpeciesWithPhotos(rawRecommended)
          : Promise.resolve(rawRecommended),
        phase === 'complete'
          ? fetchLiveCityPolicyAndCompanies({
              cityName: resolvedLoc.name,
              countryName: resolvedLoc.country,
            }).catch(() => ({ policies: [], companies: [] }))
          : Promise.resolve({ policies: [], companies: [] }),
      ]);

    const boundaryData = customBoundary
      ? { boundaryGeoJson: customBoundary.boundaryGeoJson, areaKm2: customBoundary.areaKm2 }
      : buildAnalysisBoundary(roundedLat, roundedLon, radiusKm);

    const satelliteSummary =
      satelliteRes.status === 'fulfilled' && satelliteRes.value
        ? satelliteRes.value
        : {
            provider: phase === 'fast' ? 'Biome Composite (loading Sentinel-2...)' : 'Biome + OSM Canopy Composite',
            sceneDate: new Date().toISOString().slice(0, 10),
            cloudCoverPercent: 0,
            ndviMean: Math.round(Math.min(0.75, ecology.canopyCoverPercent / 100 + 0.14) * 100) / 100,
            vegetationCoverPercent: Math.round(ecology.canopyCoverPercent),
            builtUpPercent: Math.max(15, Math.round(70 - ecology.canopyCoverPercent)),
            bareLandPercent: Math.max(5, 100 - Math.round(ecology.canopyCoverPercent) - Math.max(15, Math.round(70 - ecology.canopyCoverPercent))),
            method: 'biome-osm-composite' as const,
          };

    const effectiveCanopyPercent =
      satelliteSummary.method === 'sentinel-stac-cog'
        ? Math.round(((ecology.canopyCoverPercent + satelliteSummary.vegetationCoverPercent) / 2) * 10) / 10
        : ecology.canopyCoverPercent;

    const localTreePhotos =
      ecology.localTreePhotos.length > 0
        ? ecology.localTreePhotos
        : recommended
            .filter((sp) => Boolean(sp.imageUrl))
            .map((sp, idx) => ({
              id: `biome-photo-${idx}`,
              scientificName: sp.scientificName,
              commonName: sp.commonName,
              imageUrl: sp.imageUrl!,
              caption: `Native ${climateZone} tree recommended for ${resolvedLoc.name}`,
              sourceLabel: 'Wikimedia Commons Botanical Archive',
            }));

    const oneTreeImpact = calculateOneTreeImpact(climateZone, currentAqi.pollutants.pm25);

    const treeCapacity = analyzeTreeCapacityAndRequirements({
      analysisAreaKm2: boundaryData.areaKm2,
      canopyCoverPercent: effectiveCanopyPercent,
      ambientPm25: currentAqi.pollutants.pm25,
      climateZone,
      oneTreeImpact,
    });

    const existingTreeZones = generateExistingTreeZones({
      lat: roundedLat,
      lon: roundedLon,
      radiusKm,
      greenAnchors: ecology.greenAnchors,
      estimatedTreeCount: treeCapacity.estimatedTreeCount,
      analysisAreaKm2: boundaryData.areaKm2,
      canopyCoverPercent: effectiveCanopyPercent,
    });

    const treeIntelligence = {
      analysisAreaKm2: boundaryData.areaKm2,
      canopyCoverPercent: effectiveCanopyPercent,
      estimatedTreeCount: treeCapacity.estimatedTreeCount,
      estimatedTreeCountRange: treeCapacity.estimatedTreeCountRange,
      estimationMethod:
        'Calculated from Sentinel-2 NDVI/STAC + OSM green-space density + biome canopy cover scaled over geodesic area.',
      satelliteSummary,
      localTreePhotos,
      existingTreeZones,
      observedSpecies:
        ecology.observedSpecies.length > 0 ? ecology.observedSpecies : recommended.slice(0, 3),
      nativeRecommendedSpecies: recommended,
      speciesToAvoid: avoid,
      oneTreeImpact,
      requirementAnalysis: treeCapacity.requirementAnalysis,
    };

    const recommendedSpeciesNames = recommended.map(
      (s) => `${s.commonName} (${s.scientificName})`
    );

    const plantingZones = generatePriorityPlantingZones({
      lat: roundedLat,
      lon: roundedLon,
      radiusKm,
      windDirectionDeg: weather.windDirectionDeg,
      roadAnchors: ecology.roadAnchors,
      vulnerableSites: ecology.vulnerableSites,
      availablePlantableHectares: treeCapacity.requirementAnalysis.availablePlantableHectares,
      recommendedSpeciesNames,
    });

    const trendSummary = computeTrendSummary(histData.annualSeries);
    const lastHistYear =
      histData.annualSeries[histData.annualSeries.length - 1]?.year ??
      new Date().getUTCFullYear();
    const futureYears = [
      lastHistYear + 1,
      lastHistYear + 2,
      lastHistYear + 3,
      lastHistYear + 5,
      lastHistYear + 7,
      lastHistYear + 9,
    ];

    const bauSeries = projectFutureAqi(histData.annualSeries, futureYears);
    const recommendedInterventionSeries = simulateInterventionSeries(
      bauSeries,
      {
        treesToPlant: treeCapacity.requirementAnalysis.realisticPlantableCapacityTrees,
        evAdoptionPercent: 60,
        industrialScrubberPercent: 65,
        cleanCookingAndWasteBanPercent: 70,
        dustControlPercent: 65,
      },
      boundaryData.areaKm2,
      lastHistYear
    );

    const sourceAttribution = inferSourceAttribution({
      pollutants: currentAqi.pollutants,
      climateZone,
      population: resolvedLoc.population,
      roadDensityScore: ecology.roadDensityScore,
    });

    const actionPlaybook = buildActionPlaybook({
      locationName: resolvedLoc.name,
      usAqi: currentAqi.usAqi,
      currentPm25: currentAqi.pollutants.pm25,
      population: resolvedLoc.population,
      climateZone,
      sources: sourceAttribution,
      treeIntelligence,
      plantingZones,
    });

    const registryPolicies = getPolicyAndCompanyInitiatives({
      countryCode: resolvedLoc.countryCode,
      countryName: resolvedLoc.country,
      cityName: resolvedLoc.name,
    });

    const livePolicy = livePolicySettled;

    const governmentInitiatives = [
      ...livePolicy.policies,
      ...registryPolicies.governmentInitiatives,
    ];
    const privateInitiatives = [
      ...livePolicy.companies,
      ...registryPolicies.privateInitiatives,
    ];

    const inversionRisk = computeInversionRisk(
      weather.windSpeedKmh,
      elevationMeters,
      weather.humidityPercent
    );

    const projected2035BauAqi = bauSeries[bauSeries.length - 1]?.avgAqi ?? currentAqi.usAqi;
    const projected2035ActionAqi =
      recommendedInterventionSeries[recommendedInterventionSeries.length - 1]?.avgAqi ??
      projected2035BauAqi;

    const { affectedByFactors, whatWeCanDoSummary } = buildHistoricalDriversAndActions({
      locationName: resolvedLoc.name,
      annualSeries: histData.annualSeries,
      percentChange5Year: trendSummary.percentChange5Year,
      trendDirection: trendSummary.trendDirection,
      worstSeason: histData.worstSeason,
      climateZone,
      inversionRisk,
      windSpeedKmh: weather.windSpeedKmh,
      windCardinal: weather.windCardinal,
      sources: sourceAttribution,
      plantableTrees: treeCapacity.requirementAnalysis.realisticPlantableCapacityTrees,
      plantableHectares: treeCapacity.requirementAnalysis.availablePlantableHectares,
      topSpeciesNames: recommended.map((s) => s.commonName),
      projected2035BauAqi,
      projected2035ActionAqi,
    });

    const report: LocationAnalysisReport = {
      phase,
      location: customBoundary
        ? { ...resolvedLoc, name: `${resolvedLoc.name} (Custom Area)`, elevationMeters }
        : { ...resolvedLoc, elevationMeters },
      radiusKm,
      isCustomPolygon: Boolean(customBoundary),
      boundaryGeoJson: boundaryData.boundaryGeoJson,
      currentAqi,
      forecast48h: fastAir.forecast48h,
      historicalTrends: {
        annualSeries: histData.annualSeries,
        percentChange5Year: trendSummary.percentChange5Year,
        trendDirection: trendSummary.trendDirection,
        worstSeason: histData.worstSeason,
        dataNote: histData.dataNote,
        affectedByFactors,
        whatWeCanDoSummary,
      },
      futureProjection: {
        bauSeries,
        recommendedInterventionSeries,
        projected2030BauAqi:
          bauSeries.find((p) => p.year >= 2030)?.avgAqi ??
          bauSeries[bauSeries.length - 1]?.avgAqi ??
          currentAqi.usAqi,
        projected2035BauAqi: bauSeries[bauSeries.length - 1]?.avgAqi ?? currentAqi.usAqi,
        methodology:
          'Damped linear trend regression over multi-year PM2.5 compared against combined ecological + emission-control ramp curves.',
      },
      sourceAttribution,
      groundSensors,
      windVectors: windAndFire.windVectors,
      fireHotspots: windAndFire.fireHotspots,
      smokeTrajectory: windAndFire.smokeTrajectory,
      vulnerableSites: ecology.vulnerableSites,
      governmentInitiatives,
      privateInitiatives,
      corporateOpportunities: registryPolicies.corporateOpportunities,
      treeIntelligence,
      actionPlaybook,
      otherDetails: {
        climateZone,
        weather: {
          temperatureC: weather.temperatureC,
          humidityPercent: weather.humidityPercent,
          windSpeedKmh: weather.windSpeedKmh,
          windDirectionDeg: weather.windDirectionDeg,
          windCardinal: weather.windCardinal,
          precipitationMm: weather.precipitationMm,
        },
        inversionRisk,
        transboundaryNote: `Prevailing winds blow from ${weather.windCardinal} (${weather.windDirectionDeg}°) at ${weather.windSpeedKmh} km/h. ${windAndFire.smokeTrajectory.arrivalSummary}`,
        healthImpact: {
          cigarettesEquivalentPerDay: computeCigarettesEquivalent(currentAqi.pollutants.pm25),
          whoGuidelineExceedanceText:
            currentAqi.whoPm25Ratio <= 1
              ? 'Meets WHO annual PM2.5 guideline (≤ 5 µg/m³).'
              : `${currentAqi.whoPm25Ratio}× above WHO annual PM2.5 guideline (5 µg/m³).`,
          sensitiveGroupGuidance: currentAqi.healthAdvisory,
        },
        dataProvenance: {
          aqiSource: currentAqi.sourceLabel,
          biodiversitySource: ecology.biodiversitySource,
          spatialSource: ecology.spatialSource,
          policySource:
            livePolicy.policies.length > 0
              ? `${registryPolicies.policySource} + Live City Search`
              : registryPolicies.policySource,
          satelliteSource: satelliteSummary.provider,
          generatedAt: new Date().toISOString(),
          cacheHit: false,
        },
      },
    };

    if (!params.customPolygon && phase === 'complete') {
      const ttlSeconds = Number(process.env.CACHE_TTL_SECONDS ?? 900);
      void spatialRepository.saveCachedAnalysis(
        fullCacheKey,
        roundedLat,
        roundedLon,
        radiusKm,
        report,
        ttlSeconds
      );
      void spatialRepository.upsertLocationSnapshot(report);
    }

    return report;
  });

  return {
    ...value,
    otherDetails: {
      ...value.otherDetails,
      dataProvenance: {
        ...value.otherDetails.dataProvenance,
        cacheHit: cacheHit || value.otherDetails.dataProvenance.cacheHit,
      },
    },
  };
}

export function clearAnalysisMemoryCache(): void {
  reportCache.clear();
}
