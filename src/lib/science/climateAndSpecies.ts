import type { ClimateZone, TreeSpeciesInfo } from '@/types/aether';

/**
 * Classifies a coordinate into a broad ecological biome using latitude,
 * temperature, precipitation, and elevation.
 */
export function classifyClimateZone(
  lat: number,
  temperatureC: number,
  annualPrecipEstimateMm = 800,
  elevationMeters = 0
): ClimateZone {
  const absLat = Math.abs(lat);

  if (elevationMeters >= 2400) {
    return 'Alpine / Highland';
  }
  if (absLat >= 56) {
    return 'Boreal / Subarctic';
  }
  if (annualPrecipEstimateMm < 420 && absLat < 45) {
    return 'Arid / Semi-Arid';
  }
  if (absLat < 16) {
    return annualPrecipEstimateMm > 1400 ? 'Tropical Wet' : 'Tropical Savanna';
  }
  if (absLat >= 16 && absLat < 33) {
    return temperatureC > 18 ? 'Humid Subtropical' : 'Arid / Semi-Arid';
  }
  if (absLat >= 30 && absLat <= 43 && annualPrecipEstimateMm < 750) {
    return 'Mediterranean';
  }
  return 'Temperate Maritime / Continental';
}

interface BiomeSpeciesLibrary {
  recommended: TreeSpeciesInfo[];
  avoid: { name: string; reason: string }[];
}

const BIOME_SPECIES_MAP: Record<ClimateZone, BiomeSpeciesLibrary> = {
  'Tropical Wet': {
    recommended: [
      {
        scientificName: 'Ficus benghalensis',
        commonName: 'Banyan / Strangler Fig',
        nativeStatus: 'native',
        pmCaptureScore: 9,
        droughtTolerance: 'moderate',
        notes: 'Dense evergreen canopy with broad waxy leaves ideal for trapping fine particulates.',
      },
      {
        scientificName: 'Terminalia arjuna',
        commonName: 'Arjuna Tree',
        nativeStatus: 'native',
        pmCaptureScore: 8,
        droughtTolerance: 'moderate',
        notes: 'High dust-interception capacity along humid riverbanks and urban corridors.',
      },
      {
        scientificName: 'Alstonia scholaris',
        commonName: 'Blackboard Tree',
        nativeStatus: 'native',
        pmCaptureScore: 8,
        droughtTolerance: 'moderate',
        notes: 'Fast-growing evergreen street buffer resilient to urban exhaust.',
      },
    ],
    avoid: [
      { name: 'Eucalyptus spp. (non-native plantations)', reason: 'Depletes groundwater and emits high biogenic VOCs that elevate ozone.' },
    ],
  },
  'Tropical Savanna': {
    recommended: [
      {
        scientificName: 'Azadirachta indica',
        commonName: 'Neem',
        nativeStatus: 'native',
        pmCaptureScore: 9,
        droughtTolerance: 'high',
        notes: 'Exceptional SO₂/NO₂ tolerance, evergreen shade, and high particulate trapping on compound leaves.',
      },
      {
        scientificName: 'Pongamia pinnata',
        commonName: 'Karanj / Indian Beech',
        nativeStatus: 'native',
        pmCaptureScore: 8,
        droughtTolerance: 'high',
        notes: 'Thrives in polluted roadside soils and fixes nitrogen.',
      },
      {
        scientificName: 'Tamarindus indica',
        commonName: 'Tamarind',
        nativeStatus: 'native',
        pmCaptureScore: 8,
        droughtTolerance: 'high',
        notes: 'Long-lived windbreak species with fine leaflets that capture airborne dust.',
      },
    ],
    avoid: [
      { name: 'Prosopis juliflora (invasive mesquite)', reason: 'Displaces native biodiversity and causes severe pollen allergies.' },
    ],
  },
  'Arid / Semi-Arid': {
    recommended: [
      {
        scientificName: 'Prosopis cineraria',
        commonName: 'Khejri / Ghaf',
        nativeStatus: 'native',
        pmCaptureScore: 7,
        droughtTolerance: 'high',
        notes: 'Deep taproot thrives in hyper-arid dust belts with minimal irrigation after establishment.',
      },
      {
        scientificName: 'Ziziphus spina-christi',
        commonName: 'Christ’s Thorn Jujube',
        nativeStatus: 'native',
        pmCaptureScore: 7,
        droughtTolerance: 'high',
        notes: 'Resilient desert-edge windbreak that stabilizes dust-prone topsoil.',
      },
      {
        scientificName: 'Acacia tortilis',
        commonName: 'Umbrella Thorn Acacia',
        nativeStatus: 'native',
        pmCaptureScore: 6,
        droughtTolerance: 'high',
        notes: 'Low water footprint; forms effective perimeter dust screens.',
      },
    ],
    avoid: [
      { name: 'Thirsty ornamental lawns & tropical palms', reason: 'Unsustainable water demand in arid aquifers with minimal PM2.5 capture.' },
    ],
  },
  Mediterranean: {
    recommended: [
      {
        scientificName: 'Olea europaea',
        commonName: 'Olive Tree',
        nativeStatus: 'native',
        pmCaptureScore: 8,
        droughtTolerance: 'high',
        notes: 'Hairy underside of leaves effectively traps PM10/PM2.5 with low summer water needs.',
      },
      {
        scientificName: 'Ceratonia siliqua',
        commonName: 'Carob Tree',
        nativeStatus: 'native',
        pmCaptureScore: 8,
        droughtTolerance: 'high',
        notes: 'Drought-hardy evergreen street tree with low biogenic VOC emissions.',
      },
      {
        scientificName: 'Pinus pinea',
        commonName: 'Stone Pine',
        nativeStatus: 'native',
        pmCaptureScore: 9,
        droughtTolerance: 'high',
        vocWarning: 'Moderate terpene emissions in extreme heat; plant away from enclosed canyons.',
        notes: 'Needles provide year-round particulate filtration.',
      },
    ],
    avoid: [
      { name: 'Platanus × hispanica in high-allergen zones', reason: 'Dense trichome fuzz and pollen trigger urban respiratory flare-ups.' },
    ],
  },
  'Humid Subtropical': {
    recommended: [
      {
        scientificName: 'Ficus religiosa',
        commonName: 'Peepal / Sacred Fig',
        nativeStatus: 'native',
        pmCaptureScore: 9,
        droughtTolerance: 'moderate',
        notes: 'Large stomatal conductance and broad leaf area excel at NO₂ and PM interception.',
      },
      {
        scientificName: 'Quercus virginiana',
        commonName: 'Southern Live Oak',
        nativeStatus: 'native',
        pmCaptureScore: 9,
        droughtTolerance: 'moderate',
        vocWarning: 'Moderate isoprene emitter; pair with low-VOC species.',
        notes: 'Massive canopy longevity and storm resilience.',
      },
      {
        scientificName: 'Magnolia grandiflora',
        commonName: 'Southern Magnolia',
        nativeStatus: 'native',
        pmCaptureScore: 8,
        droughtTolerance: 'moderate',
        notes: 'Evergreen waxy foliage captures particulates all winter when deciduous trees are bare.',
      },
    ],
    avoid: [
      { name: 'Triadica sebifera (Chinese Tallow)', reason: 'Aggressive invasive species outcompeting native wetland forests.' },
    ],
  },
  'Temperate Maritime / Continental': {
    recommended: [
      {
        scientificName: 'Tilia cordata',
        commonName: 'Small-Leaved Linden',
        nativeStatus: 'native',
        pmCaptureScore: 9,
        droughtTolerance: 'moderate',
        notes: 'Low VOC emissions, tolerates compacted urban soils, and supports urban pollinators.',
      },
      {
        scientificName: 'Acer campestre',
        commonName: 'Field Maple',
        nativeStatus: 'native',
        pmCaptureScore: 8,
        droughtTolerance: 'high',
        notes: 'Compact roadside tree with rough leaf texture effective for traffic-corridor PM capture.',
      },
      {
        scientificName: 'Pinus sylvestris',
        commonName: 'Scots Pine',
        nativeStatus: 'native',
        pmCaptureScore: 9,
        droughtTolerance: 'high',
        notes: 'Year-round conifer needles capture winter heating particulates when broadleaf trees drop leaves.',
      },
    ],
    avoid: [
      { name: 'Populus spp. (high-isoprene poplars) near ozone hotspots', reason: 'High isoprene emissions react with traffic NOₓ to increase summer ground-level ozone.' },
    ],
  },
  'Boreal / Subarctic': {
    recommended: [
      {
        scientificName: 'Picea abies',
        commonName: 'Norway / Boreal Spruce',
        nativeStatus: 'native',
        pmCaptureScore: 9,
        droughtTolerance: 'moderate',
        notes: 'Cold-hardy evergreen needles trap winter wood-smoke particulates.',
      },
      {
        scientificName: 'Betula pendula',
        commonName: 'Silver Birch',
        nativeStatus: 'native',
        pmCaptureScore: 7,
        droughtTolerance: 'moderate',
        notes: 'Pioneer cold-climate species; avoid over-clustering near schools due to spring birch pollen.',
      },
      {
        scientificName: 'Pinus contorta',
        commonName: 'Lodgepole Pine',
        nativeStatus: 'native',
        pmCaptureScore: 8,
        droughtTolerance: 'high',
        notes: 'Resilient evergreen windbreak in subarctic conditions.',
      },
    ],
    avoid: [
      { name: 'Warm-temperate ornamentals', reason: 'High winter frost mortality wastes planting budgets.' },
    ],
  },
  'Alpine / Highland': {
    recommended: [
      {
        scientificName: 'Cedrus deodara',
        commonName: 'Deodar Cedar',
        nativeStatus: 'native',
        pmCaptureScore: 9,
        droughtTolerance: 'high',
        notes: 'High-altitude evergreen capturing winter heating smog in mountain valleys.',
      },
      {
        scientificName: 'Alnus nepalensis',
        commonName: 'Himalayan / Highland Alder',
        nativeStatus: 'native',
        pmCaptureScore: 7,
        droughtTolerance: 'moderate',
        notes: 'Fast-growing slope stabilizer that improves degraded mountain soils.',
      },
      {
        scientificName: 'Juniperus excelsa',
        commonName: 'Highland Juniper',
        nativeStatus: 'native',
        pmCaptureScore: 8,
        droughtTolerance: 'high',
        notes: 'Fine evergreen foliage captures dust and soot across cold dry seasons.',
      },
    ],
    avoid: [
      { name: 'Lowland fast-growing exotics', reason: 'Snow-breakage and frost kill reduce 5-year survival below 20%.' },
    ],
  },
};

export function getBiomeSpeciesRecommendations(
  climateZone: ClimateZone,
  observedSpecies: TreeSpeciesInfo[]
): {
  recommended: TreeSpeciesInfo[];
  avoid: { name: string; reason: string }[];
} {
  const lib = BIOME_SPECIES_MAP[climateZone];
  const observedNames = new Set(observedSpecies.map((s) => s.scientificName.toLowerCase()));

  const recommended = lib.recommended.map((rec) =>
    observedNames.has(rec.scientificName.toLowerCase())
      ? { ...rec, notes: `${rec.notes} (Already confirmed nearby in biodiversity records.)` }
      : rec
  );

  return {
    recommended,
    avoid: lib.avoid,
  };
}
