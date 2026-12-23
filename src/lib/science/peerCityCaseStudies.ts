import type { GeoLocation, PollutantSnapshot, SimulationParams } from '@/types/aether';

export interface PeerCityCaseStudy {
  id: string;
  city: string;
  country: string;
  countryCode: string;
  lat: number;
  lon: number;
  baselineAqiMid: number;
  baselineAqiRange: [number, number];
  primaryPollutants: Array<keyof PollutantSnapshot>;
  focusCategory: 'transport' | 'industry' | 'greening';
  beforeLabel: string;
  afterLabel: string;
  reductionHeadline: string;
  actionsTaken: string[];
  lessonTemplate: string;
  simulationMix: Omit<SimulationParams, 'treesToPlant'> & { treeShareOfCapacity: number };
}

export interface MatchedPeerCity {
  study: PeerCityCaseStudy;
  matchReason: string;
  lessonForLocation: string;
  geoLocation: GeoLocation;
}

const PEER_CITY_STUDIES: PeerCityCaseStudy[] = [
  {
    id: 'beijing',
    city: 'Beijing',
    country: 'China',
    countryCode: 'CN',
    lat: 39.9042,
    lon: 116.4074,
    baselineAqiMid: 185,
    baselineAqiRange: [130, 280],
    primaryPollutants: ['pm25', 'pm10', 'so2'],
    focusCategory: 'industry',
    beforeLabel: '~175 AQI (90 µg/m³ PM2.5, 2013)',
    afterLabel: '~90 AQI (31 µg/m³ PM2.5, 2023)',
    reductionHeadline: '−65% PM2.5 in 10 years',
    actionsTaken: [
      'Replaced coal heating across millions of homes with electric/gas heat and shut or retrofitted heavy steel/cement plants.',
      'Electrified nearly the entire municipal bus fleet and capped new fossil-car license plates.',
      'Coordinated real-time industrial shutdowns across the surrounding Beijing-Tianjin-Hebei airshed plus 100M+ peri-urban trees.',
    ],
    lessonTemplate:
      'For {city}, coordinating upwind regional emission cuts alongside coal/diesel replacement delivers the steepest drop in severe PM2.5.',
    simulationMix: {
      treeShareOfCapacity: 0.85,
      evAdoptionPercent: 75,
      industrialScrubberPercent: 90,
      cleanCookingAndWasteBanPercent: 85,
      dustControlPercent: 75,
    },
  },
  {
    id: 'mexico-city',
    city: 'Mexico City',
    country: 'Mexico',
    countryCode: 'MX',
    lat: 19.4326,
    lon: -99.1332,
    baselineAqiMid: 175,
    baselineAqiRange: [120, 260],
    primaryPollutants: ['o3', 'pm25', 'co'],
    focusCategory: 'transport',
    beforeLabel: '~190+ AQI (Severe ozone & PM, 1992)',
    afterLabel: '~95 AQI (Moderate/Sensitive, 2023)',
    reductionHeadline: '−60% peak smog episodes',
    actionsTaken: [
      'Mandated catalytic converters, removed leaded petrol, and tightened sulfur limits across all fuels.',
      'Launched Metrobús BRT rapid corridors and rotated high-emitting vehicle access (Hoy No Circula) during stagnation days.',
      'Relocated heavy refineries/foundries outside the mountain valley basin and protected surrounding forested slopes.',
    ],
    lessonTemplate:
      'Like {city}, trapping terrain or inversions require cutting tailpipe precursors (NO₂ + VOCs) and cleaner fuels together.',
    simulationMix: {
      treeShareOfCapacity: 0.7,
      evAdoptionPercent: 80,
      industrialScrubberPercent: 75,
      cleanCookingAndWasteBanPercent: 65,
      dustControlPercent: 60,
    },
  },
  {
    id: 'seoul',
    city: 'Seoul',
    country: 'South Korea',
    countryCode: 'KR',
    lat: 37.5665,
    lon: 126.978,
    baselineAqiMid: 125,
    baselineAqiRange: [85, 175],
    primaryPollutants: ['pm25', 'pm10', 'no2'],
    focusCategory: 'transport',
    beforeLabel: '~125 AQI (45 µg/m³ PM2.5, 2005)',
    afterLabel: '~65 AQI (19 µg/m³ PM2.5, 2023)',
    reductionHeadline: '−55% fine particulate concentration',
    actionsTaken: [
      'Subsidized diesel particulate filter (DPF) retrofits and early scrappage for older diesel trucks and buses.',
      'Enforced seasonal coal-power generation caps (Fine Dust Seasonal Management) during stagnant winter months.',
      'Created urban wind-ventilation forest corridors along rivers and former elevated highways (Cheonggyecheon).',
    ],
    lessonTemplate:
      '{city} can combine older-diesel scrappage, seasonal power caps, and cool river/wind corridors to prevent winter AQI spikes.',
    simulationMix: {
      treeShareOfCapacity: 0.75,
      evAdoptionPercent: 75,
      industrialScrubberPercent: 80,
      cleanCookingAndWasteBanPercent: 55,
      dustControlPercent: 70,
    },
  },
  {
    id: 'los-angeles',
    city: 'Los Angeles',
    country: 'United States',
    countryCode: 'US',
    lat: 34.0522,
    lon: -118.2437,
    baselineAqiMid: 135,
    baselineAqiRange: [80, 220],
    primaryPollutants: ['o3', 'no2', 'pm25'],
    focusCategory: 'transport',
    beforeLabel: '~165+ AQI (200+ Stage-1 smog days, 1970s)',
    afterLabel: '~65–85 AQI (<15 smog days, 2023)',
    reductionHeadline: '−75% ozone & NOₓ smog peaks',
    actionsTaken: [
      'Enforced strict tailpipe emission standards (CARB) and zero-emission vehicle sales mandates.',
      'Required port ships to plug into clean shore power and electrified drayage trucks moving freight.',
      'Controlled industrial solvent/refinery VOC leaks and required vapor-recovery fuel nozzles.',
    ],
    lessonTemplate:
      'If freight, port/highway corridors, or ozone drive {city}’s AQI, electrifying heavy trucks and tightening fuel/VOC rules yields lasting cuts.',
    simulationMix: {
      treeShareOfCapacity: 0.65,
      evAdoptionPercent: 85,
      industrialScrubberPercent: 75,
      cleanCookingAndWasteBanPercent: 50,
      dustControlPercent: 60,
    },
  },
  {
    id: 'london',
    city: 'London',
    country: 'United Kingdom',
    countryCode: 'GB',
    lat: 51.5074,
    lon: -0.1278,
    baselineAqiMid: 85,
    baselineAqiRange: [45, 130],
    primaryPollutants: ['no2', 'pm25'],
    focusCategory: 'transport',
    beforeLabel: '~90 AQI (Illegal roadside NO₂, 2016)',
    afterLabel: '~45 AQI (46% drop in roadside NO₂, 2024)',
    reductionHeadline: '−46% roadside NO₂ after ULEZ',
    actionsTaken: [
      'Rolled out the Ultra Low Emission Zone (ULEZ) charging older polluting cars and vans citywide.',
      'Deployed 1,400+ zero-emission electric buses and protected cycle superhighways.',
      'Created "School Streets" restricting idling and cars outside school gates during drop-off hours.',
    ],
    lessonTemplate:
      '{city} can adopt clean-air zones, electric bus corridors, and car-free School Streets to rapidly lower street-level NO₂ and PM2.5.',
    simulationMix: {
      treeShareOfCapacity: 0.65,
      evAdoptionPercent: 85,
      industrialScrubberPercent: 50,
      cleanCookingAndWasteBanPercent: 45,
      dustControlPercent: 55,
    },
  },
  {
    id: 'paris',
    city: 'Paris',
    country: 'France',
    countryCode: 'FR',
    lat: 48.8566,
    lon: 2.3522,
    baselineAqiMid: 80,
    baselineAqiRange: [40, 120],
    primaryPollutants: ['no2', 'pm25', 'o3'],
    focusCategory: 'greening',
    beforeLabel: '~85 AQI (Dense diesel traffic & heat, 2014)',
    afterLabel: '~42 AQI (−40% NO₂, 2024)',
    reductionHeadline: '−40% NO₂ + cooler streets',
    actionsTaken: [
      'Built 1,000+ km of protected cycling lanes and pedestrianized riverbanks and school plazas.',
      'Restricted older diesel cars via Crit’Air stickers while subsidizing heat pumps and cleaner wood stoves.',
      'Converted asphalt schoolyards into shaded "Oasis" micro-forests and planted 100,000+ street trees.',
    ],
    lessonTemplate:
      'Pairing car-free school plazas and protected bike lanes with dense street-tree planting cools {city} while cutting traffic exhaust.',
    simulationMix: {
      treeShareOfCapacity: 0.85,
      evAdoptionPercent: 80,
      industrialScrubberPercent: 45,
      cleanCookingAndWasteBanPercent: 50,
      dustControlPercent: 55,
    },
  },
  {
    id: 'medellin',
    city: 'Medellín',
    country: 'Colombia',
    countryCode: 'CO',
    lat: 6.2442,
    lon: -75.5812,
    baselineAqiMid: 95,
    baselineAqiRange: [55, 140],
    primaryPollutants: ['pm25', 'pm10', 'no2'],
    focusCategory: 'greening',
    beforeLabel: '~95 AQI (Valley PM2.5 & heat stress, 2016)',
    afterLabel: '~55 AQI (−2 °C corridor cooling, 2022)',
    reductionHeadline: '30 shaded Green Corridors + clean transit',
    actionsTaken: [
      'Transformed 30 major concrete roads and waterways into continuous multi-layer native "Green Corridors" (120,000+ plants & trees).',
      'Expanded electric metro lines, hillside cable cars, and electric buses reducing uphill diesel truck traffic.',
      'Enforced mandatory vehicle emission testing and citizen PM2.5 sensor networks (SIATA).',
    ],
    lessonTemplate:
      'Connecting {city}’s parks via continuous shaded Green Corridors rather than isolated trees cools streets and traps roadside dust.',
    simulationMix: {
      treeShareOfCapacity: 0.95,
      evAdoptionPercent: 70,
      industrialScrubberPercent: 50,
      cleanCookingAndWasteBanPercent: 55,
      dustControlPercent: 65,
    },
  },
  {
    id: 'tokyo',
    city: 'Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    lat: 35.6762,
    lon: 139.6503,
    baselineAqiMid: 70,
    baselineAqiRange: [20, 110],
    primaryPollutants: ['pm25', 'no2'],
    focusCategory: 'industry',
    beforeLabel: '~80 AQI (Diesel black-carbon haze, 2001)',
    afterLabel: '~38 AQI (Consistently Good, 2023)',
    reductionHeadline: '−55% diesel soot & PM2.5',
    actionsTaken: [
      'Enacted the 2003 Tokyo Diesel Vehicle Control Ordinance banning non-filtered diesel trucks from entering the metro area.',
      'Paired rail-first urban commuter planning with strict factory boiler NOₓ limits.',
      'Required green roofs and tree planting on new large commercial buildings.',
    ],
    lessonTemplate:
      'Even in mega-cities, strict diesel filter enforcement plus rail/transit dominance keeps {city}’s air consistently clean.',
    simulationMix: {
      treeShareOfCapacity: 0.65,
      evAdoptionPercent: 80,
      industrialScrubberPercent: 70,
      cleanCookingAndWasteBanPercent: 40,
      dustControlPercent: 65,
    },
  },
];

/**
 * Matches 3-4 peer cities whose historical pre-cleanup AQI band and dominant pollutants
 * most closely resemble the currently analyzed location.
 */
export function matchPeerCitiesForBetterAqi(params: {
  currentUsAqi: number;
  dominantPollutant: keyof PollutantSnapshot;
  locationName: string;
  countryCode?: string;
}): MatchedPeerCity[] {
  const { currentUsAqi, dominantPollutant, locationName } = params;
  const normalizedTarget = locationName.toLowerCase();

  const scored = PEER_CITY_STUDIES.filter(
    (s) => !normalizedTarget.includes(s.city.toLowerCase())
  ).map((study) => {
    const aqiDiff = Math.abs(study.baselineAqiMid - currentUsAqi);
    const inBandBonus =
      currentUsAqi >= study.baselineAqiRange[0] && currentUsAqi <= study.baselineAqiRange[1]
        ? -28
        : 0;
    const pollutantBonus = study.primaryPollutants.includes(dominantPollutant) ? -22 : 0;

    return {
      study,
      score: aqiDiff + inBandBonus + pollutantBonus,
    };
  });

  scored.sort((a, b) => a.score - b.score);

  return scored.slice(0, 4).map(({ study }) => ({
    study,
    matchReason: `Historically faced ~${study.baselineAqiRange[0]}–${study.baselineAqiRange[1]} US AQI with elevated ${study.primaryPollutants.map((p) => p.toUpperCase()).join(' / ')}`,
    lessonForLocation: study.lessonTemplate.replaceAll('{city}', locationName),
    geoLocation: {
      name: study.city,
      displayName: `${study.city}, ${study.country}`,
      lat: study.lat,
      lon: study.lon,
      country: study.country,
      countryCode: study.countryCode,
    },
  }));
}
