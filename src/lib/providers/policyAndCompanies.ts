import type {
  CorporateOpportunity,
  GovernmentInitiative,
  PrivateInitiative,
} from '@/types/aether';
import { isSafeHttpUrl } from '@/lib/security/sanitize';

const COUNTRY_POLICIES: Record<string, GovernmentInitiative[]> = {
  IN: [
    {
      title: 'National Clean Air Programme (NCAP) & PRANA Portal',
      scope: 'national',
      status: 'active',
      summary:
        'Targets 40% particulate reduction across 131 non-attainment cities via mechanical sweeping, electric bus procurement, C&D waste plants, and city clean-air action plans.',
      targetYear: 2026,
      sourceUrl: 'https://prana.cpcb.gov.in/',
      verifiedDate: '2026-01-15',
    },
    {
      title: 'BS-VI Fuel Standards, PM E-DRIVE & Electric Bus Subsidies',
      scope: 'national',
      status: 'enforced',
      summary:
        'Ultra-low sulfur tailpipe norms paired with federal demand incentives for electric 2-wheelers, 3-wheelers, charging stations, and municipal e-bus fleets.',
      sourceUrl: 'https://cpcb.nic.in/',
      verifiedDate: '2026-01-15',
    },
    {
      title: 'Commission for Air Quality Management (CAQM) & GRAP',
      scope: 'city',
      status: 'enforced',
      summary:
        'Graded Response Action Plan (GRAP) automatically enforces clean-fuel industrial norms, DG-set bans, and construction dust pauses as AQI worsens.',
      sourceUrl: 'https://caqm.nic.in/',
      verifiedDate: '2026-01-15',
    },
    {
      title: 'Nagar Van (Urban Forest) & Greening Corridors Scheme',
      scope: 'national',
      status: 'active',
      summary:
        'Central forestry grants creating multi-hectare native urban forests and avenue plantations across Indian municipalities.',
      sourceUrl: 'https://moef.gov.in/',
      verifiedDate: '2026-01-15',
    },
  ],
  US: [
    {
      title: 'US EPA Clean Air Act & Tightened PM2.5 NAAQS (9.0 µg/m³)',
      scope: 'national',
      status: 'enforced',
      summary:
        'Lowered annual fine particulate standard from 12 to 9 µg/m³, driving stricter State Implementation Plans (SIPs) for freight, ports, and power.',
      targetYear: 2032,
      sourceUrl: 'https://www.epa.gov/pm-pollution',
      verifiedDate: '2026-01-15',
    },
    {
      title: 'Clean Heavy-Duty Vehicles & Clean School Bus Program',
      scope: 'national',
      status: 'active',
      summary:
        'Federal grants funding zero-emission school buses, municipal trucks, and port electrification in high-exposure corridors.',
      sourceUrl: 'https://www.epa.gov/clean-heavy-duty-vehicles-program',
      verifiedDate: '2026-01-15',
    },
    {
      title: 'USDA Forest Service Urban & Community Forestry Grants',
      scope: 'national',
      status: 'active',
      summary:
        'Multi-billion-dollar funding for heat-island mitigation, urban tree canopy equity, and native street-tree maintenance.',
      sourceUrl: 'https://www.fs.usda.gov/managing-land/urban-forests/ucf',
      verifiedDate: '2026-01-15',
    },
  ],
  GB: [
    {
      title: 'UK Environment Act PM2.5 Targets & Clean Air Zones (ULEZ/CAZ)',
      scope: 'national',
      status: 'enforced',
      summary:
        'Legally binding PM2.5 ceiling (10 µg/m³ by 2040) paired with Ultra Low Emission Zones charging older high-emitting vehicles.',
      targetYear: 2040,
      sourceUrl: 'https://uk-air.defra.gov.uk/',
      verifiedDate: '2026-01-15',
    },
    {
      title: 'Zero Emission Bus Regional Areas (ZEBRA) & Urban Tree Challenge',
      scope: 'national',
      status: 'active',
      summary:
        'National capital funding for zero-emission municipal buses alongside Forestry Commission urban tree planting grants.',
      sourceUrl: 'https://www.gov.uk/government/organisations/department-for-environment-food-rural-affairs',
      verifiedDate: '2026-01-15',
    },
  ],
  CN: [
    {
      title: 'Action Plan for Continuous Air Quality Improvement (Beautiful China)',
      scope: 'national',
      status: 'active',
      summary:
        'Mandates ultra-low-emission steel/cement retrofits, clean winter heating, VOC reductions, and bulk freight shifts from diesel trucks to electric rail.',
      targetYear: 2027,
      sourceUrl: 'https://english.mee.gov.cn/',
      verifiedDate: '2026-01-15',
    },
    {
      title: 'National New Energy Vehicle (NEV) Mandate & Greenbelt Parks',
      scope: 'national',
      status: 'enforced',
      summary:
        'Rapid electrification of public buses, taxis, and urban delivery fleets paired with sponge-city urban forest parks.',
      sourceUrl: 'https://english.mee.gov.cn/',
      verifiedDate: '2026-01-15',
    },
  ],
  DE: [
    {
      title: 'EU Zero Pollution Action Plan & Umweltzonen (Low Emission Zones)',
      scope: 'national',
      status: 'enforced',
      summary:
        'Aligns national air policy with revised EU Ambient Air Quality Directive limits alongside municipal green-badge vehicle restrictions.',
      targetYear: 2030,
      sourceUrl: 'https://www.umweltbundesamt.de/en/topics/air',
      verifiedDate: '2026-01-15',
    },
  ],
  FR: [
    {
      title: 'Crit’Air Low Emission Mobility Zones (ZFE-m) & Wood-Heat Grants',
      scope: 'national',
      status: 'enforced',
      summary:
        'Progressive phase-out of older diesel/petrol vehicles in major metro areas paired with cycling infrastructure and clean-heating subsidies.',
      targetYear: 2030,
      sourceUrl: 'https://www.ecologie.gouv.fr/',
      verifiedDate: '2026-01-15',
    },
  ],
  BR: [
    {
      title: 'PROCONVE L8 Vehicle Standards & National Air Quality Policy',
      scope: 'national',
      status: 'active',
      summary:
        'Tightens tailpipe emission limits while deploying satellite fire monitoring and IBAMA anti-burning enforcement.',
      sourceUrl: 'https://www.gov.br/mma/',
      verifiedDate: '2026-01-15',
    },
  ],
  JP: [
    {
      title: 'Air Pollution Control Act & Automobile NOₓ/PM Law',
      scope: 'national',
      status: 'enforced',
      summary:
        'Strict metropolitan diesel particulate rules, continuous industrial telemetry, and hybrid/EV fleet transitions.',
      sourceUrl: 'https://www.env.go.jp/en/air/',
      verifiedDate: '2026-01-15',
    },
  ],
  KE: [
    {
      title: 'Kenya Air Quality Regulations & 15 Billion Trees Campaign',
      scope: 'national',
      status: 'active',
      summary:
        'Enforces NEMA industrial/vehicular emission regulations alongside a nationwide native reforestation and clean-cooking push.',
      targetYear: 2032,
      sourceUrl: 'https://www.nema.go.ke/',
      verifiedDate: '2026-01-15',
    },
  ],
  SG: [
    {
      title: 'Singapore Green Plan 2030 & Transboundary Haze Pollution Act',
      scope: 'national',
      status: 'enforced',
      summary:
        'Targets 1 million additional urban trees, 100% cleaner-energy public buses, and strict industrial/haze accountability.',
      targetYear: 2030,
      sourceUrl: 'https://www.nea.gov.sg/our-services/pollution-control/air-pollution',
      verifiedDate: '2026-01-15',
    },
  ],
  KR: [
    {
      title: 'Fine Dust Seasonal Management System & Zero-Emission Bus Program',
      scope: 'national',
      status: 'enforced',
      summary:
        'Curbs seasonal coal power generation, restricts older diesel vehicles in winter, and subsidizes hydrogen/electric transit.',
      sourceUrl: 'https://eng.me.go.kr/',
      verifiedDate: '2026-01-15',
    },
  ],
};

const GLOBAL_POLICIES: GovernmentInitiative[] = [
  {
    title: 'WHO Global Air Quality Guidelines (2021 Health Benchmark)',
    scope: 'global-framework',
    status: 'active',
    summary:
      'Sets the international health standard (5 µg/m³ annual PM2.5, 15 µg/m³ 24-hr) used by governments to tighten national clean-air laws.',
    sourceUrl: 'https://www.who.int/publications/i/item/9789240034228',
    verifiedDate: '2026-01-15',
  },
  {
    title: 'UNEP & CCAC BreatheLife Cities Coalition',
    scope: 'global-framework',
    status: 'active',
    summary:
      'Supports municipalities worldwide with air monitoring, methane/black-carbon controls, and clean-transport transitions.',
    sourceUrl: 'https://breathelife2030.org/',
    verifiedDate: '2026-01-15',
  },
  {
    title: 'C40 Cities Clean Air Accelerator',
    scope: 'city',
    status: 'active',
    summary:
      'Commits major global mayors to continuous monitoring, zero-emission transit zones, and urban greening equity.',
    sourceUrl: 'https://www.c40.org/what-we-do/scaling-up-climate-action/air-quality/',
    verifiedDate: '2026-01-15',
  },
];

const COUNTRY_COMPANIES: Record<string, PrivateInitiative[]> = {
  IN: [
    {
      organization: 'Chakr Innovation',
      sector: 'Industrial Emission Capture',
      scope: 'national',
      actionSummary:
        'Retrofits diesel generators and industrial engines with Chakr Shield devices that capture >70% of soot/PM before exhaust release.',
      whatTheyCanDoNext:
        'Scale retrofits across urban commercial complexes, hospitals, and construction sites while pairing with battery backup replacements.',
      websiteUrl: 'https://chakr.in/',
      verifiedDate: '2026-01-15',
    },
    {
      organization: 'Respirer Living Sciences',
      sector: 'Hyperlocal AQI Sensing',
      scope: 'national',
      actionSummary:
        'Deploys Atmos IoT sensor grids across Indian cities to give researchers and municipalities street-level PM2.5 hotspot data.',
      whatTheyCanDoNext:
        'Integrate automated alerts directly with municipal traffic/dust enforcement and school outdoor-activity boards.',
      websiteUrl: 'https://www.respirer.in/',
      verifiedDate: '2026-01-15',
    },
    {
      organization: 'Takachar',
      sector: 'Agricultural Biomass Tech',
      scope: 'national',
      actionSummary:
        'Converts agricultural crop residue into marketable biochar/fertilizer on-site so farmers do not burn stubble.',
      whatTheyCanDoNext:
        'Partner with food & beverage supply chains to fund rural mobile torrefaction cooperatives across upwind farm belts.',
      websiteUrl: 'https://www.takachar.com/',
      verifiedDate: '2026-01-15',
    },
  ],
  US: [
    {
      organization: 'Aclima',
      sector: 'Hyperlocal Pollution Mapping',
      scope: 'national',
      actionSummary:
        'Measures block-by-block air pollution and greenhouse gases using mobile sensor fleets to pinpoint environmental justice hotspots.',
      whatTheyCanDoNext:
        'Provide continuous before-and-after verification for urban tree planting corridors and clean freight zones.',
      websiteUrl: 'https://www.aclima.io/',
      verifiedDate: '2026-01-15',
    },
    {
      organization: 'Pachama',
      sector: 'Verified Reforestation',
      scope: 'national',
      actionSummary:
        'Uses satellite imagery and LiDAR AI to verify forest restoration carbon and biodiversity outcomes.',
      whatTheyCanDoNext:
        'Channel corporate sustainability budgets into local peri-urban native windbreak belts rather than distant monocultures.',
      websiteUrl: 'https://pachama.com/',
      verifiedDate: '2026-01-15',
    },
  ],
  GB: [
    {
      organization: 'Breathe London / Clarity Movement',
      sector: 'Civic Sensor Networks',
      scope: 'national',
      actionSummary:
        'Operates solar-powered air quality nodes outside schools, clinics, and transit hubs to track Clean Air Zone progress.',
      whatTheyCanDoNext:
        'Sponsor sensor-linked school clean-air zones and publish real-time delivery-fleet exposure dashboards.',
      websiteUrl: 'https://www.breathelondon.org/',
      verifiedDate: '2026-01-15',
    },
  ],
  DE: [
    {
      organization: 'Green City Solutions',
      sector: 'Urban Bio-Filtration',
      scope: 'national',
      actionSummary:
        'Deploys modular moss-based CityTree bio-filters that trap fine dust and cool dense plazas without soil space.',
      whatTheyCanDoNext:
        'Install bio-filtration benches at bus interchanges and underground transit exits where deep tree pits cannot fit.',
      websiteUrl: 'https://greencitysolutions.de/en/',
      verifiedDate: '2026-01-15',
    },
  ],
};

const GLOBAL_COMPANIES: PrivateInitiative[] = [
  {
    organization: 'OpenAQ',
    sector: 'Open Air Quality Data',
    scope: 'global',
    actionSummary:
      'Aggregates open government and research air-quality measurements worldwide so cities and citizens can track progress transparently.',
    whatTheyCanDoNext:
      'Expand low-cost sensor calibration pipelines in data-sparse regions across Africa, South Asia, and Latin America.',
    websiteUrl: 'https://openaq.org/',
    verifiedDate: '2026-01-15',
  },
  {
    organization: 'Clarity Movement & IQAir',
    sector: 'Monitoring & Clean Air Tech',
    scope: 'global',
    actionSummary:
      'Supplies municipal sensor grids, real-time air maps, and medical-grade indoor HEPA air purification systems.',
    whatTheyCanDoNext:
      'Bundle subsidized indoor HEPA filtration for public schools alongside outdoor municipal sensor deployments.',
    websiteUrl: 'https://www.clarity.io/',
    verifiedDate: '2026-01-15',
  },
  {
    organization: 'SUGi & Miyawaki Urban Foresters',
    sector: 'Native Urban Pocket Forests',
    scope: 'global',
    actionSummary:
      'Builds high-density native biodiversity pocket forests on degraded urban lots using 100% indigenous species.',
    whatTheyCanDoNext:
      'Partner with real-estate developers and tech campuses to turn paved parking lots into native cooling forests with 3-year care contracts.',
    websiteUrl: 'https://www.sugiproject.com/',
    verifiedDate: '2026-01-15',
  },
];

const CORPORATE_OPPORTUNITIES: CorporateOpportunity[] = [
  {
    title: 'Electrify Commercial Delivery & Commuter Fleets',
    sector: 'Logistics, E-Commerce & Ride-Hailing',
    impact: 'Cuts street-level diesel PM2.5 and NO₂ faster than any other corporate action.',
    howToImplement:
      'Transition last-mile vans, 2/3-wheelers, and employee shuttles to EVs powered by renewable PPAs with depot charging.',
  },
  {
    title: 'Adopt & Maintain Multi-Year Native Urban Pocket Forests',
    sector: 'Real Estate, Tech & Manufacturing CSR',
    impact: 'Funds the 3–5 year watering & survival care that public planting drives often lack.',
    howToImplement:
      'Sponsor mapped expansion polygons near offices, schools, and industrial perimeters using native biome species only.',
  },
  {
    title: 'Clean Backup Power & Zero-Dust Construction Sites',
    sector: 'Construction, Telecom & Data Centers',
    impact: 'Eliminates diesel generator soot spikes and coarse PM10 clouds.',
    howToImplement:
      'Replace diesel gensets with battery storage + solar, deploy acoustic/mist barriers, and wash haulage tires exiting sites.',
  },
  {
    title: 'Sponsor School HEPA Clean-Air Classrooms & Street Sensors',
    sector: 'Healthcare, Finance & Consumer Brands',
    impact: 'Immediate 70–90% indoor PM2.5 reduction for children while filling hyperlocal data gaps.',
    howToImplement:
      'Fund low-cost calibrated street monitors and HEPA purifiers in public schools inside high-AQI zones.',
  },
];

export function getPolicyAndCompanyInitiatives(params: {
  countryCode?: string;
  countryName?: string;
  cityName: string;
}): {
  governmentInitiatives: GovernmentInitiative[];
  privateInitiatives: PrivateInitiative[];
  corporateOpportunities: CorporateOpportunity[];
  policySource: string;
} {
  const code = params.countryCode?.toUpperCase() ?? '';
  const countryPolicies = COUNTRY_POLICIES[code] ?? [
    {
      title: `${params.countryName ?? 'National'} Clean Air Standards & Municipal Monitoring`,
      scope: 'national',
      status: 'active',
      summary: `National environmental agencies enforce criteria pollutant thresholds (PM2.5, NO₂, O₃) and coordinate municipal transit/zoning plans in ${params.cityName}.`,
      sourceUrl: 'https://openaq.org/',
      verifiedDate: '2026-01-15',
    },
    {
      title: `${params.cityName} Urban Greening & Public Transit Modernization`,
      scope: 'city',
      status: 'active',
      summary: `Local public works and forestry departments maintain urban parks, street trees, and bus/waste-collection operations.`,
      sourceUrl: 'https://breathelife2030.org/',
      verifiedDate: '2026-01-15',
    },
  ];

  const countryCompanies = COUNTRY_COMPANIES[code] ?? [];

  const governmentInitiatives = [...countryPolicies, ...GLOBAL_POLICIES].filter((p) =>
    isSafeHttpUrl(p.sourceUrl)
  );
  const privateInitiatives = [...countryCompanies, ...GLOBAL_COMPANIES].filter((c) =>
    isSafeHttpUrl(c.websiteUrl)
  );

  return {
    governmentInitiatives,
    privateInitiatives,
    corporateOpportunities: CORPORATE_OPPORTUNITIES,
    policySource:
      COUNTRY_POLICIES[code] !== undefined
        ? 'Verified National/Global Policy & Climate-Tech Registry'
        : 'Global Framework Registry (WHO/UNEP/C40/OpenAQ)',
  };
}
