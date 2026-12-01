import { and, desc, eq, ilike, ne, or } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { entities, nationalAssets, nationalProjects } from '../db/schema.ts';

export type AssetOperationalStatus =
  | 'operational'
  | 'under_construction'
  | 'planned'
  | 'proposed'
  | 'potential_opportunity';

interface NationalAssetSeed {
  slug: string;
  name: string;
  assetCategory: string;
  operationalStatus: AssetOperationalStatus;
  region: string;
  locationName: string;
  latitude: number | null;
  longitude: number | null;
  capacityOrScale: string;
  responsibleInstitution: string;
  linkedEntityCanonicalId?: string;
  linkedProjectSlug?: string;
  summary: string;
  verificationStatus: 'VERIFIED' | 'CORROBORATED' | 'PUBLISHED';
  sourceName: string;
  sourceUrl: string;
  lastVerifiedAt: string;
  dataGapsNote: string;
}

const NATIONAL_ASSET_SEEDS: NationalAssetSeed[] = [
  {
    slug: 'asset-gibe-iii-hydroelectric-plant',
    name: 'Gilgel Gibe III Hydroelectric Power Plant',
    assetCategory: 'energy_generation',
    operationalStatus: 'operational',
    region: 'South West Ethiopia / South Ethiopia',
    locationName: 'Omo River Gorge, Wolaita/Dawro Border',
    latitude: 6.8444,
    longitude: 37.3014,
    capacityOrScale: '1,870 MW installed capacity',
    responsibleInstitution: 'Ethiopian Electric Power (EEP)',
    linkedEntityCanonicalId: 'eth:sector:hydropower-energy',
    summary:
      'Completed and operational 1,870 MW hydroelectric generation facility on the Omo River supplying national baseload electricity.',
    verificationStatus: 'CORROBORATED',
    sourceName: 'Ethiopian Electric Power / World Bank',
    sourceUrl: 'https://data.worldbank.org/country/ethiopia',
    lastVerifiedAt: '2025-02-01',
    dataGapsNote: 'Real-time seasonal reservoir generation GWh figures are not published via open API.',
  },
  {
    slug: 'asset-gerd-hydroelectric-station',
    name: 'Grand Ethiopian Renaissance Dam (GERD) Power Complex',
    assetCategory: 'energy_generation',
    operationalStatus: 'under_construction',
    region: 'Benishangul-Gumuz',
    locationName: 'Guba, Benishangul-Gumuz Region',
    latitude: 11.2156,
    longitude: 35.0928,
    capacityOrScale: '5,150 MW design capacity (partial turbines generating)',
    responsibleInstitution: 'Ethiopian Electric Power (EEP)',
    linkedEntityCanonicalId: 'eth:project:gerd',
    linkedProjectSlug: 'grand-ethiopian-renaissance-dam-gerd',
    summary:
      'Multi-turbine Blue Nile hydropower facility with early generating units synchronized to the grid while remaining electromechanical units complete.',
    verificationStatus: 'CORROBORATED',
    sourceName: 'Ethiopian News Agency & BBC Africa',
    sourceUrl: 'https://www.ena.et/web/eng',
    lastVerifiedAt: '2025-03-01',
    dataGapsNote: 'Final commissioning date for all 13 turbines and trilateral Nile operating protocol remain open.',
  },
  {
    slug: 'asset-koysha-hydroelectric-site',
    name: 'Koysha Hydroelectric Power Station',
    assetCategory: 'energy_generation',
    operationalStatus: 'under_construction',
    region: 'South West Ethiopia',
    locationName: 'Omo River Basin, South West Ethiopia',
    latitude: 6.5667,
    longitude: 36.5667,
    capacityOrScale: '1,800–2,160 MW planned installed capacity',
    responsibleInstitution: 'Ethiopian Electric Power (EEP)',
    linkedProjectSlug: 'koysha-hydroelectric-power-project',
    summary:
      'Major Omo Basin hydroelectric dam under civil construction downstream of Gibe III; not yet generating.',
    verificationStatus: 'CORROBORATED',
    sourceName: 'Ethiopian News Agency',
    sourceUrl: 'https://www.ena.et/web/eng',
    lastVerifiedAt: '2025-02-10',
    dataGapsNote: 'Revised completion schedule and exact final capacity await EEP project audit updates.',
  },
  {
    slug: 'asset-hawassa-industrial-park-sez',
    name: 'Hawassa Industrial Park / Special Economic Zone',
    assetCategory: 'industrial_park',
    operationalStatus: 'operational',
    region: 'Sidama',
    locationName: 'Hawassa, Sidama Region',
    latitude: 7.049,
    longitude: 38.494,
    capacityOrScale: '52 export factory sheds (~140 hectares Phase 1)',
    responsibleInstitution: 'Industrial Parks Development Corporation (IPDC)',
    linkedEntityCanonicalId: 'eth:project:hawassa-industrial-park',
    linkedProjectSlug: 'hawassa-industrial-park',
    summary:
      'Zero-liquid-discharge export manufacturing park operating in Hawassa and transitioning into Ethiopia’s SEZ regime.',
    verificationStatus: 'CORROBORATED',
    sourceName: 'Ethiopian Investment Commission',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    lastVerifiedAt: '2025-02-20',
    dataGapsNote: 'Current tenant shed occupancy % fluctuates and requires direct IPDC inquiry.',
  },
  {
    slug: 'asset-bole-lemi-industrial-park',
    name: 'Bole Lemi Industrial Park (Phase I & II)',
    assetCategory: 'industrial_park',
    operationalStatus: 'operational',
    region: 'Addis Ababa',
    locationName: 'Bole Sub-City, Addis Ababa',
    latitude: 8.972,
    longitude: 38.854,
    capacityOrScale: '20+ Phase I sheds + serviced industrial land Phase II',
    responsibleInstitution: 'Industrial Parks Development Corporation (IPDC)',
    linkedEntityCanonicalId: 'eth:location:addis-ababa',
    summary:
      'Addis Ababa export manufacturing zone focused on garments, leather footwear, and pharmaceutical production.',
    verificationStatus: 'PUBLISHED',
    sourceName: 'Ethiopian Investment Commission',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    lastVerifiedAt: '2025-02-15',
    dataGapsNote: 'Quarterly export value breakdown by tenant firm is not publicly itemized.',
  },
  {
    slug: 'asset-modjo-dry-port-terminal',
    name: 'Modjo Dry Port & Multimodal Logistics Hub',
    assetCategory: 'logistics_trade',
    operationalStatus: 'operational',
    region: 'Oromia',
    locationName: 'Modjo, Oromia Region',
    latitude: 8.5867,
    longitude: 39.1211,
    capacityOrScale: 'Ethiopia’s primary inland container clearance terminal',
    responsibleInstitution: 'Ethiopian Shipping and Logistics (ESL)',
    linkedEntityCanonicalId: 'eth:project:modjo-dry-port',
    summary:
      'Inland port and customs terminal handling containerized freight along the Addis Ababa–Djibouti railway and expressway spine.',
    verificationStatus: 'CORROBORATED',
    sourceName: 'Ethiopian Shipping & Logistics / World Bank',
    sourceUrl: 'https://www.worldbank.org/en/country/ethiopia',
    lastVerifiedAt: '2025-02-15',
    dataGapsNote: 'Current container dwell time averages require customs/ESL operational bulletins.',
  },
  {
    slug: 'asset-dire-dawa-free-trade-zone',
    name: 'Dire Dawa Free Trade Zone & Rail Terminal',
    assetCategory: 'logistics_trade',
    operationalStatus: 'operational',
    region: 'Dire Dawa',
    locationName: 'Dire Dawa City Administration',
    latitude: 9.5931,
    longitude: 41.8661,
    capacityOrScale: '150 hectares designated SEZ/FTZ logistics zone',
    responsibleInstitution: 'IPDC & Ethiopian Customs Commission',
    linkedEntityCanonicalId: 'eth:location:dire-dawa',
    summary:
      'Eastern Ethiopia’s first designated Free Trade Zone linking Standard Gauge Railway freight toward Djibouti.',
    verificationStatus: 'CORROBORATED',
    sourceName: 'Ethiopian Investment Commission',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    lastVerifiedAt: '2025-02-10',
    dataGapsNote: 'Active bonded-warehouse occupancy numbers are not published in open APIs.',
  },
  {
    slug: 'asset-bishoftu-greenfield-airport',
    name: 'Bishoftu International Greenfield Mega-Airport',
    assetCategory: 'logistics_trade',
    operationalStatus: 'planned',
    region: 'Oromia',
    locationName: 'Bishoftu (Abusera), Oromia Region',
    latitude: 8.7523,
    longitude: 38.9785,
    capacityOrScale: 'Planned ~60–110M passenger ultimate multi-phase capacity',
    responsibleInstitution: 'Ethiopian Airlines Group',
    linkedEntityCanonicalId: 'eth:company:ethiopian-airlines',
    linkedProjectSlug: 'bishoftu-greenfield-mega-airport-project',
    summary:
      'Planned international aviation hub in engineering design and multilateral financing structuring; physical airport is NOT yet operational.',
    verificationStatus: 'CORROBORATED',
    sourceName: 'BBC News Africa & Ethiopian Airlines',
    sourceUrl: 'https://www.bbc.com/news/world-africa',
    lastVerifiedAt: '2025-03-05',
    dataGapsNote: 'Final debt closing and Phase 1 construction groundbreaking timeline remain pending.',
  },
  {
    slug: 'asset-gedeo-yirgacheffe-coffee-belt',
    name: 'Yirgacheffe & Gedeo Arabica Coffee Agroforestry Belt',
    assetCategory: 'agricultural_zone',
    operationalStatus: 'operational',
    region: 'South Ethiopia',
    locationName: 'Gedeo Zone (Yirgacheffe / Dilla), South Ethiopia',
    latitude: 6.1619,
    longitude: 38.2056,
    capacityOrScale: 'UNESCO Cultural Landscape & flagship washed specialty coffee origin',
    responsibleInstitution: 'Ethiopian Coffee and Tea Authority (ECTA)',
    linkedEntityCanonicalId: 'eth:location:yirgacheffe',
    summary:
      'Active smallholder coffee agroforestry zone producing internationally traded specialty Arabica beans.',
    verificationStatus: 'CORROBORATED',
    sourceName: 'UNESCO & ECTA',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    lastVerifiedAt: '2025-02-01',
    dataGapsNote: 'Real-time annual farmgate vs FOB yield spreads vary by season and washing station.',
  },
  {
    slug: 'asset-abay-blue-nile-basin',
    name: 'Abay (Blue Nile) River Basin & Lake Tana Watershed',
    assetCategory: 'water_basin',
    operationalStatus: 'operational',
    region: 'Amhara / Oromia / Benishangul-Gumuz',
    locationName: 'Lake Tana to Guba Blue Nile Corridor',
    latitude: 11.5742,
    longitude: 37.3614,
    capacityOrScale: 'Major Ethiopian highland river basin & hydropower spine',
    responsibleInstitution: 'Ministry of Water and Energy (MoWE)',
    linkedEntityCanonicalId: 'eth:location:bahir-dar',
    summary:
      'Primary hydrological basin supporting Tana Beles, Tis Abay, GERD hydropower, and highland agriculture.',
    verificationStatus: 'PUBLISHED',
    sourceName: 'World Bank / UNESCO',
    sourceUrl: 'https://data.worldbank.org/country/ethiopia',
    lastVerifiedAt: '2025-01-25',
    dataGapsNote: 'Daily hydrological gauge telemetry is not exposed publicly.',
  },
  {
    slug: 'asset-lalibela-unesco-complex',
    name: 'Rock-Hewn Churches of Lalibela (UNESCO Heritage Asset)',
    assetCategory: 'tourism_heritage',
    operationalStatus: 'operational',
    region: 'Amhara',
    locationName: 'Lalibela, North Wollo, Amhara',
    latitude: 12.0317,
    longitude: 39.0411,
    capacityOrScale: '11 medieval monolithic cave churches (UNESCO #18)',
    responsibleInstitution: 'Ethiopian Heritage Authority',
    linkedEntityCanonicalId: 'eth:tourism:lalibela',
    summary:
      'Globally recognized cultural pilgrimage and heritage tourism monument complex.',
    verificationStatus: 'CORROBORATED',
    sourceName: 'UNESCO World Heritage Centre',
    sourceUrl: 'https://whc.unesco.org/en/list/18',
    lastVerifiedAt: '2025-01-15',
    dataGapsNote: 'Current seasonal visitor counts and flight frequency vary with regional security conditions.',
  },
  {
    slug: 'asset-aau-flagship-research-campus',
    name: 'Addis Ababa University (Autonomous National Research Hub)',
    assetCategory: 'education_research',
    operationalStatus: 'operational',
    region: 'Addis Ababa',
    locationName: 'Sidist Kilo / Arat Kilo / Black Lion, Addis Ababa',
    latitude: 9.047,
    longitude: 38.761,
    capacityOrScale: 'Flagship multi-campus public research university',
    responsibleInstitution: 'Addis Ababa University / Ministry of Education',
    linkedEntityCanonicalId: 'eth:research:addis-ababa-university',
    summary:
      'Ethiopia’s oldest public research university granted autonomous governance status for engineering, health sciences, law, and Ethiopian studies.',
    verificationStatus: 'CORROBORATED',
    sourceName: 'Addis Ababa University',
    sourceUrl: 'https://www.aau.edu.et/',
    lastVerifiedAt: '2025-02-01',
    dataGapsNote: 'Annual research grant disbursements by faculty are not aggregated in a public API.',
  },
  {
    slug: 'asset-telebirr-5g-digital-rail',
    name: 'Telebirr Mobile Money & National 4G/5G Telecom Backbone',
    assetCategory: 'tech_telecom',
    operationalStatus: 'operational',
    region: 'National',
    locationName: 'Addis Ababa & National Regional Corridors',
    latitude: 9.0192,
    longitude: 38.7525,
    capacityOrScale: '47M+ registered mobile money accounts reported',
    responsibleInstitution: 'Ethio Telecom & Ethiopian Communications Authority',
    linkedEntityCanonicalId: 'eth:company:ethio-telecom',
    summary:
      'National digital payments and mobile broadband network alongside licensed competitor Safaricom Ethiopia (M-Pesa).',
    verificationStatus: 'PUBLISHED',
    sourceName: 'Ethio Telecom / Sector Reports',
    sourceUrl: 'https://www.ethiotelecom.et/',
    lastVerifiedAt: '2025-02-22',
    dataGapsNote: 'Real-time active 30-day transaction volume split across operators is proprietary.',
  },
  {
    slug: 'asset-tulu-moye-corbetti-geothermal',
    name: 'Rift Valley Geothermal Power Corridors (Tulu Moye / Corbetti)',
    assetCategory: 'energy_generation',
    operationalStatus: 'proposed',
    region: 'Oromia / Sidama',
    locationName: 'Central Ethiopian Rift Valley',
    latitude: 8.15,
    longitude: 39.13,
    capacityOrScale: 'Estimated multi-hundred MW geothermal steam potential under PPA structuring',
    responsibleInstitution: 'Ethiopian Electric Power & Private IPPs',
    linkedEntityCanonicalId: 'eth:sector:hydropower-energy',
    summary:
      'Independent power producer geothermal exploration/PPA corridors in the Rift Valley; full commercial baseload plants remain proposed/early development.',
    verificationStatus: 'PUBLISHED',
    sourceName: 'World Bank / EIC Energy Briefs',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    lastVerifiedAt: '2025-01-18',
    dataGapsNote: 'Confirmed steam-well MW bankability and commercial operation dates remain pending.',
  },
  {
    slug: 'asset-rift-valley-cold-chain-opportunity',
    name: 'Rift Valley Export Cold-Chain & Agro-Processing Corridor Opportunity',
    assetCategory: 'agricultural_zone',
    operationalStatus: 'potential_opportunity',
    region: 'Oromia / Sidama',
    locationName: 'Ziway (Batu) – Modjo – Hawassa Corridor',
    latitude: 7.93,
    longitude: 38.72,
    capacityOrScale: 'Unmet cold-storage & value-added horticulture processing capacity',
    responsibleInstitution: 'Ethiopian Investment Commission / Ministry of Agriculture',
    linkedEntityCanonicalId: 'eth:sector:horticulture-floriculture',
    summary:
      'Verified market-gap opportunity for refrigerated logistics and fruit/vegetable processing along the Modjo–Hawassa Expressway, NOT an already-built state asset.',
    verificationStatus: 'PUBLISHED',
    sourceName: 'KAKU Opportunity & EIC Sector Notes',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    lastVerifiedAt: '2025-02-15',
    dataGapsNote: 'Private feasibility study, cold-chain kWh tariffs, and off-taker contracts must be independently verified before capital commitment.',
  },
];

let assetsSeeded = false;

export async function ensureNationalAssetsSeed(): Promise<void> {
  if (assetsSeeded) return;

  const [existingAssets, allEntities, allProjects] = await Promise.all([
    db.select({ slug: nationalAssets.slug }).from(nationalAssets),
    db.select({ id: entities.id, canonicalId: entities.canonicalId }).from(entities),
    db.select({ id: nationalProjects.id, slug: nationalProjects.slug }).from(nationalProjects),
  ]);

  const existingSlugs = new Set(existingAssets.map((a) => a.slug));
  const entityMap = new Map(allEntities.map((e) => [e.canonicalId, e.id]));
  const projectMap = new Map(allProjects.map((p) => [p.slug, p.id]));

  for (const seed of NATIONAL_ASSET_SEEDS) {
    if (existingSlugs.has(seed.slug)) continue;
    await db.insert(nationalAssets).values({
      slug: seed.slug,
      name: seed.name,
      assetCategory: seed.assetCategory,
      operationalStatus: seed.operationalStatus,
      region: seed.region,
      locationName: seed.locationName,
      latitude: seed.latitude,
      longitude: seed.longitude,
      capacityOrScale: seed.capacityOrScale,
      responsibleInstitution: seed.responsibleInstitution,
      linkedEntityId: seed.linkedEntityCanonicalId ? entityMap.get(seed.linkedEntityCanonicalId) ?? null : null,
      linkedProjectId: seed.linkedProjectSlug ? projectMap.get(seed.linkedProjectSlug) ?? null : null,
      summary: seed.summary,
      verificationStatus: seed.verificationStatus,
      sourceName: seed.sourceName,
      sourceUrl: seed.sourceUrl,
      lastVerifiedAt: seed.lastVerifiedAt,
      dataGapsNote: seed.dataGapsNote,
    });
  }

  assetsSeeded = true;
}

export async function getNationalAssets(filters?: {
  category?: string;
  status?: string;
  region?: string;
  q?: string;
}) {

  const conditions = [eq(nationalAssets.verificationStatus, 'VERIFIED'), ne(nationalAssets.dataOrigin, 'seed_reference')];
  if (filters?.category && filters.category !== 'all') {
    conditions.push(eq(nationalAssets.assetCategory, filters.category));
  }
  if (filters?.status && filters.status !== 'all') {
    conditions.push(eq(nationalAssets.operationalStatus, filters.status));
  }
  if (filters?.region && filters.region !== 'all') {
    conditions.push(ilike(nationalAssets.region, `%${filters.region}%`));
  }
  if (filters?.q && filters.q.trim()) {
    const p = `%${filters.q.trim()}%`;
    const cond = or(
      ilike(nationalAssets.name, p),
      ilike(nationalAssets.summary, p),
      ilike(nationalAssets.responsibleInstitution, p),
      ilike(nationalAssets.locationName, p)
    );
    if (cond) conditions.push(cond);
  }

  const assets = conditions.length
    ? await db.select().from(nationalAssets).where(and(...conditions)).orderBy(desc(nationalAssets.id))
    : await db.select().from(nationalAssets).orderBy(desc(nationalAssets.id));

  const all = await db.select().from(nationalAssets).where(and(eq(nationalAssets.verificationStatus, 'VERIFIED'), ne(nationalAssets.dataOrigin, 'seed_reference')));
  const statusSummary = {
    operational: all.filter((a) => a.operationalStatus === 'operational').length,
    under_construction: all.filter((a) => a.operationalStatus === 'under_construction').length,
    planned: all.filter((a) => a.operationalStatus === 'planned').length,
    proposed: all.filter((a) => a.operationalStatus === 'proposed').length,
    potential_opportunity: all.filter((a) => a.operationalStatus === 'potential_opportunity').length,
    total: all.length,
  };

  return { assets, statusSummary };
}
