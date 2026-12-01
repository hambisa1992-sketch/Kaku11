import { and, desc, eq, ilike, inArray, ne, or } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  commercialListings,
  economicIndicators,
  entities,
  entityAliases,
  entityLinks,
  entityLocations,
  entitySourceEvidence,
  knowledgeRecords,
  nationalProjects,
  sources,
} from '../db/schema.ts';
import { sanitizeUntrustedText, slugify } from '../lib/security.ts';

export interface CanonicalEntitySeed {
  canonicalId: string;
  name: string;
  entityType:
    | 'person'
    | 'government_institution'
    | 'company'
    | 'university_research'
    | 'location'
    | 'tourism_site'
    | 'economic_sector'
    | 'commodity_resource'
    | 'project'
    | 'investment_opportunity'
    | 'exporter_supplier'
    | 'policy_law'
    | 'event_program'
    | 'national_challenge'
    | 'skill_labour_demand'
    | 'infrastructure'
    | 'market_trade'
    | 'climate_resilience'
    | 'natural_asset';
  primaryDomain: string;
  domains: string[];
  summary: string;
  description: string;
  region: string;
  officialUrl?: string;
  verificationStatus: 'VERIFIED' | 'CORROBORATED' | 'PUBLISHED';
  dataOrigin?: 'editorial_curated' | 'seed_reference';
  aliases: Array<{ alias: string; language?: string; aliasType?: string }>;
  locations?: Array<{
    region: string;
    zone?: string;
    cityTown?: string;
    latitude?: number;
    longitude?: number;
    locationRole?: string;
  }>;
  matchPatterns: RegExp[];
}

const TRANSLITERATION_EQUIVALENTS: Array<[RegExp, string]> = [
  [/\baddis\s+abeba\b/g, 'addis ababa'],
  [/\bfinfinne+\b/g, 'addis ababa'],
  [/\bawassa\b/g, 'hawassa'],
  [/\babbay\b/g, 'abay'],
  [/\bharer\b/g, 'harar'],
  [/\baksum\b/g, 'axum'],
  [/\bjima\b/g, 'jimma'],
  [/\bmekele\b/g, 'mekelle'],
  [/\bmodjo\b/g, 'mojo'],
  [/\boromiya+\b/g, 'oromia'],
  [/\bsidaama+\b/g, 'sidama'],
  [/\bitoophiya+\b/g, 'ethiopia'],
];

export function normalizeAlias(raw: string): string {
  let normalized = raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [pattern, replacement] of TRANSLITERATION_EQUIVALENTS) {
    normalized = normalized.replace(pattern, replacement);
  }
  return normalized.trim();
}

export async function resolveOrCreateEntity(input: {
  canonicalId?: string;
  name: string;
  entityType: string;
  primaryDomain: string;
  domains?: string[];
  summary: string;
  description?: string;
  region?: string | null;
  officialUrl?: string | null;
  verificationStatus?: string;
  dataOrigin?: string;
  aliases?: Array<{ alias: string; language?: string; aliasType?: string }>;
}): Promise<{ entity: typeof entities.$inferSelect; created: boolean }> {
  const cleanName = sanitizeUntrustedText(input.name, 160);
  const normName = normalizeAlias(cleanName);
  const candidateCanonicalId =
    input.canonicalId || `eth:${slugify(input.entityType)}:${slugify(normName || cleanName)}`;
  const candidateSlug = slugify(cleanName) || slugify(candidateCanonicalId);

  // 1. Check canonicalId or slug
  const existingDirect = await db
    .select()
    .from(entities)
    .where(or(eq(entities.canonicalId, candidateCanonicalId), eq(entities.slug, candidateSlug)))
    .limit(1);

  if (existingDirect.length > 0) {
    return { entity: existingDirect[0], created: false };
  }

  // 2. Check normalized alias table (prevents duplicates across spellings/languages/transliterations)
  const allCandidateNorms = new Set<string>([normName]);
  for (const a of input.aliases || []) {
    const na = normalizeAlias(a.alias);
    if (na) allCandidateNorms.add(na);
  }

  const normList = Array.from(allCandidateNorms).filter(Boolean);
  if (normList.length > 0) {
    const matchedAlias = await db
      .select()
      .from(entityAliases)
      .where(inArray(entityAliases.normalizedAlias, normList))
      .limit(1);

    if (matchedAlias.length > 0) {
      const [found] = await db
        .select()
        .from(entities)
        .where(eq(entities.id, matchedAlias[0].entityId))
        .limit(1);
      if (found) {
        return { entity: found, created: false };
      }
    }
  }

  // 3. Create canonical entity + deterministic aliases
  const [created] = await db
    .insert(entities)
    .values({
      canonicalId: candidateCanonicalId,
      slug: candidateSlug,
      name: cleanName,
      entityType: input.entityType,
      primaryDomain: input.primaryDomain,
      domains: input.domains && input.domains.length > 0 ? input.domains : [input.primaryDomain],
      summary: sanitizeUntrustedText(input.summary, 450),
      description: sanitizeUntrustedText(input.description || input.summary, 2000),
      country: 'Ethiopia',
      region: input.region || 'National',
      officialUrl: input.officialUrl || null,
      verificationStatus: input.verificationStatus || 'PUBLISHED',
      dataOrigin: input.dataOrigin || 'editorial_curated',
    })
    .onConflictDoNothing({ target: entities.canonicalId })
    .returning();

  const entity =
    created ||
    (
      await db
        .select()
        .from(entities)
        .where(eq(entities.canonicalId, candidateCanonicalId))
        .limit(1)
    )[0];

  const aliasesToInsert = [
    { alias: cleanName, language: 'en', aliasType: 'official' },
    ...(input.aliases || []),
  ];

  for (const a of aliasesToInsert) {
    const cleanAlias = sanitizeUntrustedText(a.alias, 160);
    const norm = normalizeAlias(cleanAlias);
    if (!cleanAlias || !norm) continue;
    await db
      .insert(entityAliases)
      .values({
        entityId: entity.id,
        alias: cleanAlias,
        normalizedAlias: norm,
        language: a.language || 'en',
        aliasType: a.aliasType || 'official',
      })
      .onConflictDoNothing({ target: entityAliases.normalizedAlias });
  }

  return { entity, created: Boolean(created) };
}

const CANONICAL_ENTITY_SEEDS: CanonicalEntitySeed[] = [
  // Regions, Cities & Agricultural Origin Hubs
  {
    canonicalId: 'eth:location:addis-ababa',
    name: 'Addis Ababa',
    entityType: 'location',
    primaryDomain: 'discovery',
    domains: ['discovery', 'economy', 'business', 'investment', 'government', 'living', 'tourism'],
    summary: 'Federal capital of Ethiopia, diplomatic hub of the African Union, and primary commercial center.',
    description:
      'Addis Ababa serves as Ethiopia’s federal capital, aviation crossroads via Bole International Airport, financial center hosting the National Bank of Ethiopia, and diplomatic seat of the African Union and UNECA.',
    region: 'Addis Ababa',
    officialUrl: 'https://www.ethiopia.gov.et/',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'Finfinne', language: 'om', aliasType: 'local_name' },
      { alias: 'Addis Abeba', language: 'en', aliasType: 'transliteration' },
      { alias: 'አዲስ አበባ', language: 'am', aliasType: 'local_name' },
      { alias: 'Bole', language: 'en', aliasType: 'colloquial' },
    ],
    locations: [{ region: 'Addis Ababa', cityTown: 'Addis Ababa', latitude: 8.9806, longitude: 38.7578, locationRole: 'capital' }],
    matchPatterns: [/addis\s*abab|addis\s*abeb|finfinne|አዲስ\s*አበባ|bole\s+lemi/i],
  },
  {
    canonicalId: 'eth:location:oromia',
    name: 'Oromia Region',
    entityType: 'location',
    primaryDomain: 'discovery',
    domains: ['discovery', 'agriculture', 'business', 'tourism', 'infrastructure', 'investment'],
    summary: 'Ethiopia’s largest regional state by population and land area, spanning major coffee, horticulture, and expressway corridors.',
    description:
      'Oromia surrounds Addis Ababa and encompasses western Arabica coffee zones (Jimma, Wollega, Guji), Rift Valley floriculture corridors (Ziway/Bishoftu), Bale Mountains National Park, and the Modjo–Hawassa transport spine.',
    region: 'Oromia',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'Oromia', language: 'en', aliasType: 'official' },
      { alias: 'Oromiyaa', language: 'om', aliasType: 'local_name' },
      { alias: 'ኦሮሚያ', language: 'am', aliasType: 'local_name' },
    ],
    locations: [{ region: 'Oromia', cityTown: 'Adama', latitude: 8.54, longitude: 39.27, locationRole: 'region_hub' }],
    matchPatterns: [/oromia|oromiyaa|ኦሮሚያ|adama|bishoftu|ziway|jimma|bale mountains|modjo/i],
  },
  {
    canonicalId: 'eth:location:sidama',
    name: 'Sidama Region',
    entityType: 'location',
    primaryDomain: 'agriculture',
    domains: ['agriculture', 'business', 'investment', 'tourism', 'discovery'],
    summary: 'Southern Rift Valley regional state centered in Hawassa, known for washed Arabica coffee and industrial textiles.',
    description:
      'Sidama Region combines smallholder highland Arabica coffee production with export manufacturing centered around Hawassa Industrial Park.',
    region: 'Sidama',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'Sidama', language: 'en', aliasType: 'official' },
      { alias: 'Sidaama', language: 'om', aliasType: 'transliteration' },
      { alias: 'ሲዳማ', language: 'am', aliasType: 'local_name' },
    ],
    locations: [{ region: 'Sidama', cityTown: 'Hawassa', latitude: 7.0621, longitude: 38.4763, locationRole: 'capital' }],
    matchPatterns: [/sidama|sidaama|ሲዳማ|hawassa|awassa/i],
  },
  {
    canonicalId: 'eth:location:amhara',
    name: 'Amhara Region',
    entityType: 'location',
    primaryDomain: 'tourism',
    domains: ['tourism', 'discovery', 'agriculture', 'education'],
    summary: 'Northern highland regional state home to Lalibela, Gondar, Lake Tana, Simien Mountains, and Bahir Dar.',
    description:
      'Amhara Region encompasses major cultural and natural UNESCO World Heritage sites alongside significant teff, sesame, and livestock agriculture.',
    region: 'Amhara',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'Amhara', language: 'en', aliasType: 'official' },
      { alias: 'አማራ', language: 'am', aliasType: 'local_name' },
    ],
    locations: [{ region: 'Amhara', cityTown: 'Bahir Dar', latitude: 11.5742, longitude: 37.3614, locationRole: 'capital' }],
    matchPatterns: [/amhara|አማራ|bahir dar|gondar|lalibela|simien|tana/i],
  },
  {
    canonicalId: 'eth:location:tigray',
    name: 'Tigray Region',
    entityType: 'location',
    primaryDomain: 'discovery',
    domains: ['discovery', 'tourism', 'news', 'education'],
    summary: 'Northernmost Ethiopian regional state centered in Mekelle, home to Axum archaeological heritage.',
    description:
      'Tigray Region hosts ancient Aksumite archaeological monuments, Mekelle’s industrial and university cluster, and northern sesame corridors.',
    region: 'Tigray',
    verificationStatus: 'PUBLISHED',
    aliases: [
      { alias: 'Tigray', language: 'en', aliasType: 'official' },
      { alias: 'ትግራይ', language: 'am', aliasType: 'local_name' },
    ],
    locations: [{ region: 'Tigray', cityTown: 'Mekelle', latitude: 13.4967, longitude: 39.4753, locationRole: 'capital' }],
    matchPatterns: [/tigray|ትግራይ|mekelle|axum|aksum/i],
  },
  {
    canonicalId: 'eth:location:dire-dawa',
    name: 'Dire Dawa',
    entityType: 'location',
    primaryDomain: 'business',
    domains: ['business', 'infrastructure', 'investment', 'discovery'],
    summary: 'Chartered city in eastern Ethiopia and key rail-logistics and free-trade zone gateway toward Djibouti.',
    description:
      'Dire Dawa anchors eastern Ethiopia’s industrial and dry-port corridor along the Addis Ababa–Djibouti Standard Gauge Railway.',
    region: 'Dire Dawa',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'Dirre Dhawaa', language: 'om', aliasType: 'local_name' },
      { alias: 'ድሬዳዋ', language: 'am', aliasType: 'local_name' },
    ],
    locations: [{ region: 'Dire Dawa', cityTown: 'Dire Dawa', latitude: 9.5931, longitude: 41.8661, locationRole: 'logistics_node' }],
    matchPatterns: [/dire\s*dawa|ድሬዳዋ|dirre\s*dhawaa/i],
  },
  {
    canonicalId: 'eth:location:hawassa',
    name: 'Hawassa',
    entityType: 'location',
    primaryDomain: 'investment',
    domains: ['investment', 'business', 'tourism', 'living'],
    summary: 'Capital of Sidama Region on Lake Hawassa and host of the flagship Hawassa Industrial Park.',
    description:
      'Hawassa is a major Rift Valley administrative, university, tourism, and export-apparel manufacturing city.',
    region: 'Sidama',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'Awassa', language: 'en', aliasType: 'transliteration' },
      { alias: 'ሀዋሳ', language: 'am', aliasType: 'local_name' },
    ],
    locations: [{ region: 'Sidama', cityTown: 'Hawassa', latitude: 7.0621, longitude: 38.4763, locationRole: 'city' }],
    matchPatterns: [/hawassa|awassa|ሀዋሳ/i],
  },
  {
    canonicalId: 'eth:location:yirgacheffe',
    name: 'Yirgacheffe & Gedeo Coffee Highlands',
    entityType: 'location',
    primaryDomain: 'agriculture',
    domains: ['agriculture', 'business', 'tourism', 'discovery'],
    summary: 'World-renowned Arabica coffee origin and UNESCO-inscribed Gedeo Cultural Landscape in southern Ethiopia.',
    description:
      'Yirgacheffe in Gedeo Zone produces floral washed Arabica coffees under indigenous agroforestry systems recognized by UNESCO.',
    region: 'South Ethiopia',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'Yirgacheffe', language: 'en', aliasType: 'official' },
      { alias: 'Gedeo Zone', language: 'en', aliasType: 'official' },
      { alias: 'ይርጋጨፌ', language: 'am', aliasType: 'local_name' },
    ],
    locations: [{ region: 'South Ethiopia', zone: 'Gedeo', cityTown: 'Yirgacheffe', latitude: 6.1619, longitude: 38.2056, locationRole: 'production_hub' }],
    matchPatterns: [/yirgacheffe|gedeo|ይርጋጨፌ/i],
  },
  {
    canonicalId: 'eth:location:jimma',
    name: 'Jimma Coffee & Agro-Research Hub',
    entityType: 'location',
    primaryDomain: 'agriculture',
    domains: ['agriculture', 'education', 'business'],
    summary: 'Southwestern Oromia city, coffee trade hub, and home to Jimma Agricultural Research Center and Jimma University.',
    description:
      'Jimma anchors forest and semi-forest Arabica coffee cultivation and national coffee agronomy research in southwestern Ethiopia.',
    region: 'Oromia',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'Jima', language: 'om', aliasType: 'transliteration' },
      { alias: 'ጅማ', language: 'am', aliasType: 'local_name' },
    ],
    locations: [{ region: 'Oromia', zone: 'Jimma', cityTown: 'Jimma', latitude: 7.6734, longitude: 36.8344, locationRole: 'production_hub' }],
    matchPatterns: [/jimma|jima|ጅማ/i],
  },

  // Government Institutions & Regulators
  {
    canonicalId: 'eth:org:national-bank-of-ethiopia',
    name: 'National Bank of Ethiopia (NBE)',
    entityType: 'government_institution',
    primaryDomain: 'economy',
    domains: ['economy', 'government', 'business', 'investment'],
    summary: 'Central bank of Ethiopia overseeing monetary policy, foreign exchange directives, and banking supervision.',
    description:
      'Established as Ethiopia’s central monetary authority, NBE sets exchange-rate regulations, reserve requirements, interest-rate policy, and export FX retention directives.',
    region: 'Addis Ababa',
    officialUrl: 'https://nbe.gov.et/',
    verificationStatus: 'VERIFIED',
    aliases: [
      { alias: 'NBE', language: 'en', aliasType: 'abbreviation' },
      { alias: 'National Bank of Ethiopia', language: 'en', aliasType: 'official' },
      { alias: 'የኢትዮጵያ ብሔራዊ ባንክ', language: 'am', aliasType: 'local_name' },
    ],
    locations: [{ region: 'Addis Ababa', cityTown: 'Addis Ababa', latitude: 9.0192, longitude: 38.7525, locationRole: 'headquarters' }],
    matchPatterns: [/national bank of ethiopia|\bnbe\b|ብሔራዊ ባንክ/i],
  },
  {
    canonicalId: 'eth:org:ethiopian-investment-commission',
    name: 'Ethiopian Investment Commission (EIC)',
    entityType: 'government_institution',
    primaryDomain: 'investment',
    domains: ['investment', 'government', 'business'],
    summary: 'Federal agency administering foreign investment licensing, one-stop services, and investment promotion.',
    description:
      'EIC regulates and facilitates foreign direct investment under Investment Proclamation No. 1180/2020 and coordinates industrial park incentives.',
    region: 'Addis Ababa',
    officialUrl: 'https://www.investethiopia.gov.et/',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'EIC', language: 'en', aliasType: 'abbreviation' },
      { alias: 'Ethiopian Investment Commission', language: 'en', aliasType: 'official' },
      { alias: 'የኢትዮጵያ ኢንቨስትመንት ኮሚሽን', language: 'am', aliasType: 'local_name' },
    ],
    locations: [{ region: 'Addis Ababa', cityTown: 'Addis Ababa', latitude: 9.0108, longitude: 38.7613, locationRole: 'headquarters' }],
    matchPatterns: [/ethiopian investment commission|\beic\b|investethiopia/i],
  },
  {
    canonicalId: 'eth:org:ministry-of-finance',
    name: 'Ministry of Finance Ethiopia',
    entityType: 'government_institution',
    primaryDomain: 'economy',
    domains: ['economy', 'government', 'investment'],
    summary: 'Federal ministry managing national fiscal policy, public budgets, sovereign debt restructuring, and PPP frameworks.',
    description:
      'The Ministry of Finance leads Ethiopia’s federal budget execution, tax policy coordination, and external financing negotiations with multilateral partners.',
    region: 'Addis Ababa',
    officialUrl: 'https://www.mofed.gov.et/',
    verificationStatus: 'PUBLISHED',
    aliases: [
      { alias: 'MoF', language: 'en', aliasType: 'abbreviation' },
      { alias: 'MoFED', language: 'en', aliasType: 'abbreviation' },
      { alias: 'Ministry of Finance', language: 'en', aliasType: 'official' },
    ],
    matchPatterns: [/ministry of finance|\bmofed\b/i],
  },
  {
    canonicalId: 'eth:org:ethiopian-statistical-service',
    name: 'Ethiopian Statistical Service (ESS)',
    entityType: 'government_institution',
    primaryDomain: 'economy',
    domains: ['economy', 'government', 'education'],
    summary: 'Official national statistical agency producing CPI inflation, agricultural surveys, labor, and demographic datasets.',
    description:
      'ESS is Ethiopia’s statutory source for national Consumer Price Index releases, household surveys, and agricultural production statistics.',
    region: 'Addis Ababa',
    officialUrl: 'https://ess.gov.et/',
    verificationStatus: 'PUBLISHED',
    aliases: [
      { alias: 'ESS', language: 'en', aliasType: 'abbreviation' },
      { alias: 'Central Statistical Agency', language: 'en', aliasType: 'colloquial' },
    ],
    matchPatterns: [/ethiopian statistical service|\bess\b|central statistical/i],
  },
  {
    canonicalId: 'eth:org:ethiopian-coffee-tea-authority',
    name: 'Ethiopian Coffee and Tea Authority (ECTA)',
    entityType: 'government_institution',
    primaryDomain: 'agriculture',
    domains: ['agriculture', 'business', 'government'],
    summary: 'Federal authority regulating coffee, tea, and spice quality grading, traceability, and export promotion.',
    description:
      'ECTA oversees Ethiopia’s coffee origin traceability, exporter licensing, cupping standards, and international specialty coffee branding.',
    region: 'Addis Ababa',
    verificationStatus: 'PUBLISHED',
    aliases: [
      { alias: 'ECTA', language: 'en', aliasType: 'abbreviation' },
      { alias: 'Coffee & Tea Authority', language: 'en', aliasType: 'colloquial' },
    ],
    matchPatterns: [/coffee and tea authority|coffee & tea|\becta\b/i],
  },
  {
    canonicalId: 'eth:org:office-of-pm',
    name: 'Office of the Prime Minister of Ethiopia',
    entityType: 'person',
    primaryDomain: 'government',
    domains: ['government', 'news', 'discovery'],
    summary: 'Federal executive office coordinating national macroeconomic reforms and federal ministry mandates.',
    description:
      'Canonical institutional leadership entity tracking verified federal executive directives and national policy announcements without partisan endorsement.',
    region: 'Addis Ababa',
    verificationStatus: 'PUBLISHED',
    aliases: [
      { alias: 'PMO Ethiopia', language: 'en', aliasType: 'abbreviation' },
      { alias: 'Prime Minister Abiy Ahmed', language: 'en', aliasType: 'official' },
    ],
    matchPatterns: [/prime minister|abiy ahmed|\bpmo\b/i],
  },

  // Enterprises, Logistics & Market Institutions
  {
    canonicalId: 'eth:company:ethiopian-airlines',
    name: 'Ethiopian Airlines Group',
    entityType: 'company',
    primaryDomain: 'business',
    domains: ['business', 'tourism', 'infrastructure', 'economy'],
    summary: 'Africa’s largest aviation group by fleet and network, operating passenger, cargo (perishables/flowers), and MRO hubs out of Addis Ababa.',
    description:
      'Ethiopian Airlines connects Addis Ababa to 130+ global destinations, carries cut-flower and specialty agricultural air freight, and sponsors the Bishoftu mega-airport development.',
    region: 'Addis Ababa',
    officialUrl: 'https://www.ethiopianairlines.com/',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'Ethiopian Airlines', language: 'en', aliasType: 'official' },
      { alias: 'ET', language: 'en', aliasType: 'abbreviation' },
      { alias: 'የኢትዮጵያ አየር መንገድ', language: 'am', aliasType: 'local_name' },
    ],
    locations: [{ region: 'Addis Ababa', cityTown: 'Bole', latitude: 8.9779, longitude: 38.7993, locationRole: 'headquarters' }],
    matchPatterns: [/ethiopian airlines|bole international|bishoftu.*airport/i],
  },
  {
    canonicalId: 'eth:company:ethio-telecom',
    name: 'Ethio Telecom',
    entityType: 'company',
    primaryDomain: 'business',
    domains: ['business', 'investment', 'infrastructure', 'economy'],
    summary: 'Ethiopia’s incumbent telecommunications and Telebirr mobile money operator undergoing partial capital-market listing.',
    description:
      'Ethio Telecom provides nationwide mobile, fiber, cloud, and digital-payment (Telebirr) infrastructure across Ethiopia.',
    region: 'Addis Ababa',
    officialUrl: 'https://www.ethiotelecom.et/',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'Telebirr', language: 'en', aliasType: 'colloquial' },
      { alias: 'ኢትዮ ቴሌኮም', language: 'am', aliasType: 'local_name' },
    ],
    matchPatterns: [/ethio telecom|telebirr/i],
  },
  {
    canonicalId: 'eth:org:ethiopia-commodity-exchange',
    name: 'Ethiopia Commodity Exchange (ECX)',
    entityType: 'exporter_supplier',
    primaryDomain: 'business',
    domains: ['business', 'agriculture', 'economy'],
    summary: 'Organized spot commodity exchange trading standardized lots of Ethiopian coffee, sesame, and pulses.',
    description:
      'ECX provides quality warehousing, grading, and price discovery for agricultural exporters alongside direct specialty-coffee export channels.',
    region: 'Addis Ababa',
    verificationStatus: 'PUBLISHED',
    aliases: [{ alias: 'ECX', language: 'en', aliasType: 'abbreviation' }],
    matchPatterns: [/commodity exchange|\becx\b/i],
  },
  {
    canonicalId: 'eth:company:ethiopian-shipping-logistics',
    name: 'Ethiopian Shipping and Logistics (ESL)',
    entityType: 'exporter_supplier',
    primaryDomain: 'business',
    domains: ['business', 'infrastructure'],
    summary: 'Multimodal freight and dry-port operator linking Ethiopian exporters and importers through Modjo and Djibouti.',
    description:
      'ESL manages Ethiopia’s dry ports (including Modjo and Dire Dawa) and multimodal sea-rail-road logistics corridors.',
    region: 'Oromia',
    verificationStatus: 'PUBLISHED',
    aliases: [{ alias: 'ESLSE', language: 'en', aliasType: 'abbreviation' }],
    matchPatterns: [/shipping.*logistics|\besl\b|\beslse\b|dry port/i],
  },

  // Universities & Research Institutions
  {
    canonicalId: 'eth:research:addis-ababa-university',
    name: 'Addis Ababa University (AAU)',
    entityType: 'university_research',
    primaryDomain: 'education',
    domains: ['education', 'discovery', 'economy', 'health'],
    summary: 'Ethiopia’s oldest and flagship public research university, recently granted autonomous governance status.',
    description:
      'AAU leads graduate research across engineering, medicine, economics, Ethiopian studies, and agricultural sciences.',
    region: 'Addis Ababa',
    officialUrl: 'https://www.aau.edu.et/',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'AAU', language: 'en', aliasType: 'abbreviation' },
      { alias: 'አዲስ አበባ ዩኒቨርሲቲ', language: 'am', aliasType: 'local_name' },
    ],
    locations: [{ region: 'Addis Ababa', cityTown: 'Addis Ababa', latitude: 9.047, longitude: 38.761, locationRole: 'campus' }],
    matchPatterns: [/addis ababa university|\baau\b|university/i],
  },
  {
    canonicalId: 'eth:research:eiar',
    name: 'Ethiopian Institute of Agricultural Research (EIAR)',
    entityType: 'university_research',
    primaryDomain: 'education',
    domains: ['education', 'agriculture', 'business'],
    summary: 'Federal agricultural research network (including Jimma Coffee Research Center) developing resilient crop varieties.',
    description:
      'EIAR conducts research on highland Arabica coffee genetics, wheat self-sufficiency, soil fertility, and climate adaptation.',
    region: 'Oromia',
    verificationStatus: 'PUBLISHED',
    aliases: [{ alias: 'EIAR', language: 'en', aliasType: 'abbreviation' }],
    matchPatterns: [/agricultural research|\beiar\b/i],
  },

  // Commodities & Economic Sectors
  {
    canonicalId: 'eth:commodity:arabica-coffee',
    name: 'Ethiopian Arabica Coffee',
    entityType: 'commodity_resource',
    primaryDomain: 'agriculture',
    domains: ['agriculture', 'business', 'economy', 'tourism', 'education', 'investment'],
    summary: 'Ethiopia’s flagship foreign-exchange export crop, originating in southwestern highland forests and specialty zones.',
    description:
      'Arabica coffee underpins millions of smallholder livelihoods across Oromia, Sidama, and South Ethiopia, connecting domestic grading (ECX/ECTA), direct specialty export, rail/dry-port logistics, and global commodity markets.',
    region: 'Oromia & Sidama',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'Coffee', language: 'en', aliasType: 'colloquial' },
      { alias: 'Buna', language: 'om', aliasType: 'local_name' },
      { alias: 'ቡና', language: 'am', aliasType: 'local_name' },
      { alias: 'Arabica Coffee', language: 'en', aliasType: 'official' },
    ],
    matchPatterns: [/coffee|arabica|buna|ቡና/i],
  },
  {
    canonicalId: 'eth:commodity:oilseeds-sesame',
    name: 'Ethiopian Oilseeds & Sesame',
    entityType: 'commodity_resource',
    primaryDomain: 'agriculture',
    domains: ['agriculture', 'business', 'economy'],
    summary: 'Major non-coffee agricultural export pillar led by Humera and Wollega sesame varieties.',
    description:
      'Sesame and oilseeds are key merchandise export earners cultivated across northwestern and western Ethiopian agricultural lowlands.',
    region: 'Amhara & Tigray',
    verificationStatus: 'PUBLISHED',
    aliases: [
      { alias: 'Sesame', language: 'en', aliasType: 'colloquial' },
      { alias: 'Oilseeds', language: 'en', aliasType: 'official' },
    ],
    matchPatterns: [/sesame|oilseed/i],
  },
  {
    canonicalId: 'eth:sector:horticulture-floriculture',
    name: 'Ethiopian Horticulture & Cut Flowers Sector',
    entityType: 'economic_sector',
    primaryDomain: 'business',
    domains: ['business', 'agriculture', 'investment'],
    summary: 'High-value air-freighted export sector concentrated in Rift Valley and highland greenhouse clusters.',
    description:
      'Ethiopia ranks among Africa’s largest cut-flower exporters, leveraging high-altitude sunlight, Ziway/Bishoftu/Holleta farms, and Ethiopian Airlines cold-chain cargo.',
    region: 'Oromia',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'Cut Flowers', language: 'en', aliasType: 'colloquial' },
      { alias: 'Floriculture', language: 'en', aliasType: 'official' },
    ],
    matchPatterns: [/flower|floriculture|horticulture/i],
  },
  {
    canonicalId: 'eth:sector:hydropower-energy',
    name: 'Ethiopian Hydropower & Regional Power Grid',
    entityType: 'economic_sector',
    primaryDomain: 'infrastructure',
    domains: ['infrastructure', 'economy', 'investment'],
    summary: 'Renewable electricity generation and East African cross-border power interconnection sector.',
    description:
      'Ethiopia’s electricity mix is dominated by hydropower (GERD, Gilgel Gibe, Koysha) supplying domestic industry and regional exports to Kenya, Djibouti, and Sudan.',
    region: 'National',
    verificationStatus: 'CORROBORATED',
    aliases: [{ alias: 'Electricity Export', language: 'en', aliasType: 'colloquial' }],
    matchPatterns: [/hydropower|electricity|power export|geothermal|energy/i],
  },

  // Tourism & UNESCO Heritage Sites
  {
    canonicalId: 'eth:tourism:lalibela',
    name: 'Rock-Hewn Churches of Lalibela',
    entityType: 'tourism_site',
    primaryDomain: 'tourism',
    domains: ['tourism', 'discovery'],
    summary: '12th–13th century monolithic volcanic rock-carved churches and UNESCO World Heritage site in Amhara.',
    description:
      'Eleven medieval monolithic cave churches carved from living red basaltic scoria, forming one of Ethiopia’s premier cultural pilgrimage and heritage destinations.',
    region: 'Amhara',
    officialUrl: 'https://whc.unesco.org/en/list/18',
    verificationStatus: 'CORROBORATED',
    aliases: [{ alias: 'Lalibela', language: 'en', aliasType: 'colloquial' }, { alias: 'ላሊበላ', language: 'am', aliasType: 'local_name' }],
    locations: [{ region: 'Amhara', cityTown: 'Lalibela', latitude: 12.0317, longitude: 39.0411, locationRole: 'heritage_site' }],
    matchPatterns: [/lalibela|ላሊበላ/i],
  },
  {
    canonicalId: 'eth:tourism:simien-mountains',
    name: 'Simien Mountains National Park',
    entityType: 'tourism_site',
    primaryDomain: 'tourism',
    domains: ['tourism', 'discovery'],
    summary: 'UNESCO natural heritage massif in northern Ethiopia famed for Ras Dashen, Walia ibex, and Gelada baboons.',
    description:
      'Dramatic Afro-alpine escarpments and trekking circuits in Amhara Region supporting endemic wildlife conservation and eco-tourism.',
    region: 'Amhara',
    officialUrl: 'https://whc.unesco.org/en/list/9',
    verificationStatus: 'CORROBORATED',
    aliases: [{ alias: 'Simien Mountains', language: 'en', aliasType: 'colloquial' }],
    locations: [{ region: 'Amhara', latitude: 13.1833, longitude: 38.0667, locationRole: 'heritage_site' }],
    matchPatterns: [/simien|ras dashen/i],
  },
  {
    canonicalId: 'eth:tourism:bale-mountains',
    name: 'Bale Mountains National Park',
    entityType: 'tourism_site',
    primaryDomain: 'tourism',
    domains: ['tourism', 'discovery', 'agriculture'],
    summary: 'Inscribed on the UNESCO World Heritage List in 2023; Afro-alpine plateau and Harenna Forest in Oromia.',
    description:
      'Vital watershed and biodiversity sanctuary harboring the Ethiopian wolf and wild forest Arabica coffee ecosystems.',
    region: 'Oromia',
    officialUrl: 'https://whc.unesco.org/en/statesparties/et',
    verificationStatus: 'CORROBORATED',
    aliases: [{ alias: 'Bale Mountains', language: 'en', aliasType: 'colloquial' }],
    locations: [{ region: 'Oromia', latitude: 6.8333, longitude: 39.75, locationRole: 'heritage_site' }],
    matchPatterns: [/bale mountains|harenna/i],
  },
  {
    canonicalId: 'eth:tourism:harar-jugol',
    name: 'Harar Jugol Fortified Historic Town',
    entityType: 'tourism_site',
    primaryDomain: 'tourism',
    domains: ['tourism', 'discovery'],
    summary: 'UNESCO World Heritage historic walled city in eastern Ethiopia celebrated for Islamic heritage and coffee culture.',
    description:
      'Sixteenth-century fortified town of 82 mosques, traditional Harari architecture, and historic spice and coffee trading networks.',
    region: 'Harari',
    officialUrl: 'https://whc.unesco.org/en/list/1189',
    verificationStatus: 'CORROBORATED',
    aliases: [{ alias: 'Harar Jugol', language: 'en', aliasType: 'official' }],
    locations: [{ region: 'Harari', cityTown: 'Harar', latitude: 9.3139, longitude: 42.1181, locationRole: 'heritage_site' }],
    matchPatterns: [/harar|jugol|ሐረር/i],
  },

  // Projects & Infrastructure
  {
    canonicalId: 'eth:project:gerd',
    name: 'Grand Ethiopian Renaissance Dam (GERD)',
    entityType: 'project',
    primaryDomain: 'infrastructure',
    domains: ['infrastructure', 'economy', 'news', 'government'],
    summary: 'Flagship ~5,150 MW hydroelectric dam on the Blue Nile (Abay) River in Benishangul-Gumuz Region.',
    description:
      'Domestically financed flagship hydropower project generating electricity through early turbines while downstream Nile basin water-sharing agreements remain under diplomatic scrutiny.',
    region: 'Benishangul-Gumuz',
    officialUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'CORROBORATED',
    aliases: [
      { alias: 'GERD', language: 'en', aliasType: 'abbreviation' },
      { alias: 'Abay Dam', language: 'en', aliasType: 'colloquial' },
      { alias: 'ታላቁ የኢትዮጵያ ህዳሴ ግድብ', language: 'am', aliasType: 'local_name' },
      { alias: 'Hidha Haaromsa Guddicha', language: 'om', aliasType: 'local_name' },
    ],
    locations: [{ region: 'Benishangul-Gumuz', cityTown: 'Guba', latitude: 11.2156, longitude: 35.0928, locationRole: 'project_site' }],
    matchPatterns: [/gerd|renaissance dam|ህዳሴ|hidha|blue nile|abay/i],
  },
  {
    canonicalId: 'eth:project:addis-djibouti-railway',
    name: 'Addis Ababa–Djibouti Standard Gauge Railway',
    entityType: 'project',
    primaryDomain: 'infrastructure',
    domains: ['infrastructure', 'business', 'economy'],
    summary: '752 km electrified standard-gauge rail corridor connecting Addis Ababa and Modjo Dry Port to Djibouti.',
    description:
      'Operational freight and passenger rail backbone serving Ethiopian import/export trade corridors alongside highway trucking.',
    region: 'Addis Ababa / Oromia / Dire Dawa / Somali',
    verificationStatus: 'CORROBORATED',
    aliases: [{ alias: 'Ethio-Djibouti Railway', language: 'en', aliasType: 'colloquial' }],
    matchPatterns: [/djibouti.*rail|standard gauge railway|ethio-djibouti/i],
  },
  {
    canonicalId: 'eth:project:hawassa-industrial-park',
    name: 'Hawassa Industrial Park (HIP)',
    entityType: 'investment_opportunity',
    primaryDomain: 'investment',
    domains: ['investment', 'business', 'infrastructure'],
    summary: 'Export-focused industrial park in Sidama Region featuring zero-liquid-discharge textile and apparel infrastructure.',
    description:
      'Developed by IPDC and licensed through EIC, Hawassa Industrial Park offers plug-and-play factory sheds for textile, garment, and light-manufacturing exporters.',
    region: 'Sidama',
    officialUrl: 'https://www.investethiopia.gov.et/',
    verificationStatus: 'CORROBORATED',
    aliases: [{ alias: 'HIP', language: 'en', aliasType: 'abbreviation' }],
    locations: [{ region: 'Sidama', cityTown: 'Hawassa', latitude: 7.049, longitude: 38.494, locationRole: 'industrial_park' }],
    matchPatterns: [/hawassa industrial park|industrial park|\bhip\b/i],
  },
  {
    canonicalId: 'eth:project:modjo-dry-port',
    name: 'Modjo Dry Port & Logistics Terminal',
    entityType: 'project',
    primaryDomain: 'infrastructure',
    domains: ['infrastructure', 'business', 'investment'],
    summary: 'Ethiopia’s primary inland container dry port handling export consolidation and Djibouti corridor clearance.',
    description:
      'Operated by Ethiopian Shipping & Logistics on the Modjo–Hawassa and Addis–Djibouti interchange.',
    region: 'Oromia',
    verificationStatus: 'CORROBORATED',
    aliases: [{ alias: 'Modjo Dry Port', language: 'en', aliasType: 'colloquial' }],
    locations: [{ region: 'Oromia', cityTown: 'Modjo', latitude: 8.5867, longitude: 39.1211, locationRole: 'logistics_node' }],
    matchPatterns: [/modjo|dry port|logistics terminal/i],
  },

  // Laws, Policies & Economic Programs
  {
    canonicalId: 'eth:policy:investment-proclamation-1180',
    name: 'Investment Proclamation No. 1180/2020',
    entityType: 'policy_law',
    primaryDomain: 'investment',
    domains: ['investment', 'government', 'business'],
    summary: 'Ethiopia’s governing investment statute establishing the negative-list foreign market-access framework.',
    description:
      'Administered by EIC alongside Regulation No. 474/2020, specifying minimum foreign capital rules, sector openings, and investor protections.',
    region: 'National',
    officialUrl: 'https://www.investethiopia.gov.et/',
    verificationStatus: 'PUBLISHED',
    aliases: [
      { alias: 'Proclamation 1180/2020', language: 'en', aliasType: 'colloquial' },
      { alias: 'Regulation 474/2020', language: 'en', aliasType: 'colloquial' },
    ],
    matchPatterns: [/1180\/2020|474\/2020|investment proclamation|foreign investment/i],
  },
  {
    canonicalId: 'eth:policy:nbe-fx-reform-2024',
    name: 'NBE Market-Based FX Reform (July 2024)',
    entityType: 'event_program',
    primaryDomain: 'economy',
    domains: ['economy', 'business', 'investment', 'government', 'news'],
    summary: 'July 29, 2024 National Bank of Ethiopia directive shifting the Ethiopian Birr to a market-clearing float paired with a $3.4B IMF ECF.',
    description:
      'Landmark monetary reform affecting export FX retention, parallel-market spread compression, bank FX auctions, and short-term imported input costs.',
    region: 'National',
    officialUrl: 'https://nbe.gov.et/',
    verificationStatus: 'PUBLISHED',
    aliases: [
      { alias: 'Birr Float 2024', language: 'en', aliasType: 'colloquial' },
      { alias: 'IMF ECF Program', language: 'en', aliasType: 'colloquial' },
      { alias: 'Homegrown Economic Reform 2.0', language: 'en', aliasType: 'official' },
    ],
    matchPatterns: [/fx|exchange rate|birr|imf|extended credit facility|float|monetary/i],
  },

  // Ethiopia Opportunity Graph Extensions (Challenges, Skills/Labour, Assets, Infrastructure & Opportunities)
  {
    canonicalId: 'eth:challenge:post-harvest-cold-chain-loss',
    name: 'Horticultural Post-Harvest & Cold-Chain Deficit',
    entityType: 'national_challenge',
    primaryDomain: 'agriculture',
    domains: ['agriculture', 'infrastructure', 'business', 'investment'],
    summary: 'Structural lack of refrigerated packhouses and pre-cooling hubs between Rift Valley/Sidama farms and Bole cargo terminals.',
    description:
      'High-value avocado, berry, and floriculture producers outside Addis Ababa experience avoidable spoilage when cold-chain storage and refrigerated trucking capacity lag harvest volumes.',
    region: 'Oromia & Sidama',
    verificationStatus: 'CORROBORATED',
    aliases: [{ alias: 'Cold Chain Deficit', language: 'en', aliasType: 'colloquial' }],
    matchPatterns: [/cold.?chain|post.?harvest|refrigerated storage|spoilage/i],
  },
  {
    canonicalId: 'eth:challenge:fx-import-input-constraint',
    name: 'Foreign Exchange & Imported Input Bottleneck',
    entityType: 'national_challenge',
    primaryDomain: 'economy',
    domains: ['economy', 'business', 'investment'],
    summary: 'Transitional import-cost and working-capital pressures affecting manufacturers, fertilizers, and spare parts.',
    description:
      'Following the July 2024 market-based FX transition, formal bank FX access improved alongside sharper Birr cost pass-through on imported machinery, pharmaceuticals, and industrial inputs.',
    region: 'National',
    verificationStatus: 'PUBLISHED',
    aliases: [{ alias: 'FX Input Constraint', language: 'en', aliasType: 'colloquial' }],
    matchPatterns: [/import.*input|foreign exchange bottleneck|fx constraint/i],
  },
  {
    canonicalId: 'eth:challenge:drought-watershed-climate-risk',
    name: 'Seasonal Drought & Watershed Siltation Exposure',
    entityType: 'climate_resilience',
    primaryDomain: 'agriculture',
    domains: ['agriculture', 'infrastructure', 'discovery'],
    summary: 'Erratic Belg/Kiremt rains in pastoral lowlands and highland soil erosion affecting agriculture and hydropower catchments.',
    description:
      'Climate variability threatens pastoral livelihoods in Borena/Somali lowlands and increases sediment load into Blue Nile, Awash, and Omo reservoirs.',
    region: 'Multi-Regional',
    verificationStatus: 'CORROBORATED',
    aliases: [{ alias: 'Climate Drought Risk', language: 'en', aliasType: 'colloquial' }],
    matchPatterns: [/drought|watershed|flooding|climate exposure|rainfall variability/i],
  },
  {
    canonicalId: 'eth:skill:agro-industrial-tvet-talent',
    name: 'Agro-Processing, Cold-Chain & Textile TVET Talent Pool',
    entityType: 'skill_labour_demand',
    primaryDomain: 'education',
    domains: ['education', 'business', 'agriculture', 'investment'],
    summary: 'Workforce pipeline linking Ministry of Labor & Skills TVET institutes, Jimma/Hawassa universities, and industrial/agro parks.',
    description:
      'Employer demand concentrates on certified coffee quality graders, GlobalGAP packhouse operators, electrical maintenance technicians, and software/fintech engineers.',
    region: 'National',
    verificationStatus: 'PUBLISHED',
    aliases: [{ alias: 'Ethiopian TVET & Skills Pipeline', language: 'en', aliasType: 'colloquial' }],
    matchPatterns: [/tvet|skills demand|workforce|labour demand|labor demand|training/i],
  },
  {
    canonicalId: 'eth:asset:rift-valley-geothermal-solar',
    name: 'Rift Valley Renewable Energy & Agro-Water Endowment',
    entityType: 'natural_asset',
    primaryDomain: 'infrastructure',
    domains: ['infrastructure', 'agriculture', 'investment'],
    summary: 'High solar irradiance (5.5+ kWh/m²/day) and Rift Valley geothermal steam corridors supporting off-grid cold storage and industry.',
    description:
      'Ethiopia’s Rift Valley combines natural geothermal reserves (Tulu Moye, Corbetti) and solar irradiance alongside fertile volcanic soils.',
    region: 'Oromia & Sidama',
    verificationStatus: 'PUBLISHED',
    aliases: [{ alias: 'Rift Valley Renewable Endowment', language: 'en', aliasType: 'colloquial' }],
    matchPatterns: [/solar irradiance|geothermal.*rift|renewable endowment/i],
  },
  {
    canonicalId: 'eth:opportunity:rift-valley-cold-chain-logistics',
    name: 'Rift Valley Solar Cold-Chain & Agro-Export Hubs',
    entityType: 'investment_opportunity',
    primaryDomain: 'investment',
    domains: ['investment', 'agriculture', 'infrastructure', 'business'],
    summary: 'Opportunity hypothesis linking Rift Valley horticultural surpluses, solar mini-grids, Modjo–Hawassa expressway, and Bole air cargo.',
    description:
      'Evidence-grounded investment concept connecting documented post-harvest losses with expressway access and EIC agro-processing incentives; requires site feasibility and bankable offtake.',
    region: 'Oromia & Sidama',
    verificationStatus: 'PUBLISHED',
    aliases: [{ alias: 'Rift Valley Cold Chain Opportunity', language: 'en', aliasType: 'colloquial' }],
    matchPatterns: [/solar.*cold.?chain|agro.?export hub|cold storage opportunity/i],
  },
];

const CANONICAL_LINKS_SEED: Array<{
  from: string;
  to: string;
  relationType: string;
  evidenceSummary: string;
  sourceUrl?: string;
}> = [
  // Coffee cross-domain graph (Agriculture -> Regions -> Regulators -> Logistics -> Macro -> Research)
  {
    from: 'eth:commodity:arabica-coffee',
    to: 'eth:location:oromia',
    relationType: 'produces',
    evidenceSummary: 'Oromia (Jimma, Guji, Wollega) supplies the largest regional share of Ethiopian Arabica coffee.',
    sourceUrl: 'https://data.worldbank.org/country/ethiopia',
  },
  {
    from: 'eth:commodity:arabica-coffee',
    to: 'eth:location:sidama',
    relationType: 'produces',
    evidenceSummary: 'Sidama highlands produce premium washed Arabica coffee exported globally.',
    sourceUrl: 'https://data.worldbank.org/country/ethiopia',
  },
  {
    from: 'eth:commodity:arabica-coffee',
    to: 'eth:location:yirgacheffe',
    relationType: 'produces',
    evidenceSummary: 'Yirgacheffe & Gedeo agroforestry systems produce signature specialty Arabica coffee.',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
  },
  {
    from: 'eth:commodity:arabica-coffee',
    to: 'eth:location:jimma',
    relationType: 'produces',
    evidenceSummary: 'Jimma serves as western Ethiopia’s primary forest coffee origin and agronomy research hub.',
    sourceUrl: 'https://ess.gov.et/',
  },
  {
    from: 'eth:commodity:arabica-coffee',
    to: 'eth:org:ethiopian-coffee-tea-authority',
    relationType: 'regulated_by',
    evidenceSummary: 'ECTA regulates coffee export grading, quality traceability, and exporter licensing.',
  },
  {
    from: 'eth:commodity:arabica-coffee',
    to: 'eth:org:ethiopia-commodity-exchange',
    relationType: 'exports',
    evidenceSummary: 'Standardized coffee lots trade via ECX alongside direct specialty export channels.',
  },
  {
    from: 'eth:commodity:arabica-coffee',
    to: 'eth:project:modjo-dry-port',
    relationType: 'corridors_with',
    evidenceSummary: 'Containerized coffee exports clear inland customs at Modjo Dry Port toward Djibouti.',
  },
  {
    from: 'eth:commodity:arabica-coffee',
    to: 'eth:project:addis-djibouti-railway',
    relationType: 'corridors_with',
    evidenceSummary: 'Addis–Djibouti Standard Gauge Railway carries containerized agricultural exports to maritime terminals.',
  },
  {
    from: 'eth:commodity:arabica-coffee',
    to: 'eth:research:eiar',
    relationType: 'researches',
    evidenceSummary: 'EIAR and Jimma Coffee Research Center develop disease-resistant highland Arabica cultivars.',
  },
  {
    from: 'eth:commodity:arabica-coffee',
    to: 'eth:policy:nbe-fx-reform-2024',
    relationType: 'regulated_by',
    evidenceSummary: 'NBE foreign-exchange retention and float directives directly shape coffee exporter Birr proceeds.',
    sourceUrl: 'https://nbe.gov.et/',
  },
  // Trade, Horticulture & Investment Graph
  {
    from: 'eth:sector:horticulture-floriculture',
    to: 'eth:company:ethiopian-airlines',
    relationType: 'exports',
    evidenceSummary: 'Ethiopian Airlines cold-chain cargo airlifts cut flowers from Addis Ababa to European and Middle Eastern auctions.',
  },
  {
    from: 'eth:sector:horticulture-floriculture',
    to: 'eth:location:oromia',
    relationType: 'located_in',
    evidenceSummary: 'Major floriculture greenhouse clusters operate in Ziway, Bishoftu, and Holleta in Oromia.',
  },
  {
    from: 'eth:project:hawassa-industrial-park',
    to: 'eth:location:hawassa',
    relationType: 'located_in',
    evidenceSummary: 'Hawassa Industrial Park operates within Hawassa city in Sidama Region.',
  },
  {
    from: 'eth:project:hawassa-industrial-park',
    to: 'eth:org:ethiopian-investment-commission',
    relationType: 'regulated_by',
    evidenceSummary: 'EIC administers industrial park investment licensing and one-stop export investor permits.',
    sourceUrl: 'https://www.investethiopia.gov.et/',
  },
  {
    from: 'eth:policy:investment-proclamation-1180',
    to: 'eth:org:ethiopian-investment-commission',
    relationType: 'implements',
    evidenceSummary: 'Investment Proclamation No. 1180/2020 defines EIC’s mandate and negative-list market access rules.',
    sourceUrl: 'https://www.investethiopia.gov.et/',
  },
  {
    from: 'eth:policy:investment-proclamation-1180',
    to: 'eth:org:national-bank-of-ethiopia',
    relationType: 'regulated_by',
    evidenceSummary: 'Foreign equity inflows and profit repatriation under Proclamation 1180/2020 require NBE registration.',
    sourceUrl: 'https://nbe.gov.et/',
  },
  // Macro & Financial Policy Graph
  {
    from: 'eth:policy:nbe-fx-reform-2024',
    to: 'eth:org:national-bank-of-ethiopia',
    relationType: 'implements',
    evidenceSummary: 'NBE issued the July 29, 2024 market-determined exchange rate directive.',
    sourceUrl: 'https://nbe.gov.et/',
  },
  {
    from: 'eth:policy:nbe-fx-reform-2024',
    to: 'eth:org:ministry-of-finance',
    relationType: 'corridors_with',
    evidenceSummary: 'Fiscal consolidation under the Ministry of Finance accompanies NBE monetary reform and the $3.4B IMF ECF.',
  },
  {
    from: 'eth:policy:nbe-fx-reform-2024',
    to: 'eth:org:ethiopian-statistical-service',
    relationType: 'related_domain',
    evidenceSummary: 'ESS national CPI tracking measures household price pass-through following the 2024 Birr float.',
  },
  {
    from: 'eth:company:ethio-telecom',
    to: 'eth:org:ministry-of-finance',
    relationType: 'regulated_by',
    evidenceSummary: 'Partial public equity offering and telecom liberalization align with Ministry of Finance SOE reforms.',
  },
  // Energy & Infrastructure Graph
  {
    from: 'eth:project:gerd',
    to: 'eth:sector:hydropower-energy',
    relationType: 'implements',
    evidenceSummary: 'GERD anchors Ethiopia’s hydropower generation capacity and East African grid integration.',
  },
  {
    from: 'eth:project:addis-djibouti-railway',
    to: 'eth:location:addis-ababa',
    relationType: 'located_in',
    evidenceSummary: 'Railway corridor originates in Addis Ababa (Sebeta/Lebu) connecting east via Adama and Dire Dawa.',
  },
  {
    from: 'eth:project:addis-djibouti-railway',
    to: 'eth:location:dire-dawa',
    relationType: 'corridors_with',
    evidenceSummary: 'Dire Dawa serves as a primary eastern rail logistics and industrial hub on the Djibouti corridor.',
  },
  {
    from: 'eth:project:modjo-dry-port',
    to: 'eth:company:ethiopian-shipping-logistics',
    relationType: 'implements',
    evidenceSummary: 'ESL operates Modjo Dry Port as Ethiopia’s largest inland freight terminal.',
  },
  // Tourism & Heritage Graph
  {
    from: 'eth:tourism:lalibela',
    to: 'eth:location:amhara',
    relationType: 'located_in',
    evidenceSummary: 'Lalibela sits in North Wollo Zone of Amhara Region.',
  },
  {
    from: 'eth:tourism:simien-mountains',
    to: 'eth:location:amhara',
    relationType: 'located_in',
    evidenceSummary: 'Simien Mountains National Park spans northern Gondar highlands in Amhara Region.',
  },
  {
    from: 'eth:tourism:bale-mountains',
    to: 'eth:location:oromia',
    relationType: 'located_in',
    evidenceSummary: 'Bale Mountains National Park sits in southeastern Oromia Region.',
  },
  {
    from: 'eth:tourism:bale-mountains',
    to: 'eth:commodity:arabica-coffee',
    relationType: 'related_domain',
    evidenceSummary: 'Harenna Forest inside the Bale ecosystem hosts wild forest Arabica coffee genetic reserves.',
  },
  {
    from: 'eth:tourism:harar-jugol',
    to: 'eth:commodity:arabica-coffee',
    relationType: 'related_domain',
    evidenceSummary: 'Eastern Hararghe highlands surrounding Harar are historic origins of dry-processed Harar coffee.',
  },
  {
    from: 'eth:research:addis-ababa-university',
    to: 'eth:location:addis-ababa',
    relationType: 'located_in',
    evidenceSummary: 'Addis Ababa University main campuses operate across Addis Ababa.',
  },
  {
    from: 'eth:company:ethiopian-airlines',
    to: 'eth:location:addis-ababa',
    relationType: 'located_in',
    evidenceSummary: 'Ethiopian Airlines Group operates its global hub from Bole International Airport in Addis Ababa.',
  },
  {
    from: 'eth:commodity:oilseeds-sesame',
    to: 'eth:location:amhara',
    relationType: 'produces',
    evidenceSummary: 'Northwestern Amhara lowlands (Metema/Humera corridor) produce major export sesame crops.',
  },
  {
    from: 'eth:commodity:oilseeds-sesame',
    to: 'eth:location:tigray',
    relationType: 'produces',
    evidenceSummary: 'Western Tigray Humera corridor is historically noted for export-grade white sesame.',
  },
  // Ethiopia Opportunity Graph Cross-Domain Links
  {
    from: 'eth:challenge:post-harvest-cold-chain-loss',
    to: 'eth:sector:horticulture-floriculture',
    relationType: 'constrains_sector',
    evidenceSummary: 'Insufficient regional pre-cooling capacity causes post-harvest loss for Rift Valley perishables.',
  },
  {
    from: 'eth:opportunity:rift-valley-cold-chain-logistics',
    to: 'eth:challenge:post-harvest-cold-chain-loss',
    relationType: 'addresses_challenge',
    evidenceSummary: 'Decentralized solar cold-storage nodes target documented horticultural spoilage bottlenecks.',
  },
  {
    from: 'eth:opportunity:rift-valley-cold-chain-logistics',
    to: 'eth:asset:rift-valley-geothermal-solar',
    relationType: 'leverages_asset',
    evidenceSummary: 'High Rift Valley solar irradiance supports off-grid or hybrid cold-storage refrigeration.',
  },
  {
    from: 'eth:opportunity:rift-valley-cold-chain-logistics',
    to: 'eth:skill:agro-industrial-tvet-talent',
    relationType: 'requires_skill',
    evidenceSummary: 'Requires refrigeration maintenance technicians and GlobalGAP packhouse quality staff.',
  },
  {
    from: 'eth:opportunity:rift-valley-cold-chain-logistics',
    to: 'eth:company:ethiopian-airlines',
    relationType: 'exports',
    evidenceSummary: 'Air-cargo perishable uplift via Bole International Airport connects packed produce to Gulf/EU buyers.',
  },
  {
    from: 'eth:challenge:fx-import-input-constraint',
    to: 'eth:policy:nbe-fx-reform-2024',
    relationType: 'shaped_by',
    evidenceSummary: 'NBE’s July 2024 FX float directly altered formal currency access and imported input pricing.',
  },
  {
    from: 'eth:challenge:drought-watershed-climate-risk',
    to: 'eth:project:gerd',
    relationType: 'impacts_infrastructure',
    evidenceSummary: 'Highland watershed management and rainfall variability shape long-term reservoir inflow and sediment.',
  },
  {
    from: 'eth:skill:agro-industrial-tvet-talent',
    to: 'eth:project:hawassa-industrial-park',
    relationType: 'supplies_talent',
    evidenceSummary: 'Regional TVET centers and universities train technicians and QA specialists for SEZ tenants.',
  },
];

let graphSeededOnce = false;

export async function linkRecordToEntities(record: {
  id: number;
  title: string;
  summary: string;
  domain: string;
  region?: string | null;
  sourceId?: number | null;
}): Promise<number> {
  const haystack = `${record.title} ${record.summary} ${record.region || ''}`;
  const matchedCanonicalIds: string[] = [];

  for (const seed of CANONICAL_ENTITY_SEEDS) {
    if (seed.matchPatterns.some((rx) => rx.test(haystack))) {
      matchedCanonicalIds.push(seed.canonicalId);
    }
  }

  if (matchedCanonicalIds.length === 0) return 0;

  const matchedEntities = await db
    .select()
    .from(entities)
    .where(inArray(entities.canonicalId, matchedCanonicalIds));

  let linksCreated = 0;
  for (const ent of matchedEntities) {
    const existing = await db
      .select({ id: entitySourceEvidence.id })
      .from(entitySourceEvidence)
      .where(
        and(
          eq(entitySourceEvidence.entityId, ent.id),
          eq(entitySourceEvidence.knowledgeRecordId, record.id)
        )
      )
      .limit(1);

    if (existing.length === 0) {
      await db.insert(entitySourceEvidence).values({
        entityId: ent.id,
        knowledgeRecordId: record.id,
        sourceId: record.sourceId ?? null,
        roleInRecord: ent.primaryDomain === record.domain ? 'subject' : 'cross_domain_reference',
        confidence: 88,
      });
      linksCreated += 1;
    }
  }

  return linksCreated;
}

export async function ensureCanonicalKnowledgeGraph(): Promise<void> {
  if (graphSeededOnce) return;

  const entityIdByCanonical = new Map<string, number>();

  for (const seed of CANONICAL_ENTITY_SEEDS) {
    const { entity, created } = await resolveOrCreateEntity({
      canonicalId: seed.canonicalId,
      name: seed.name,
      entityType: seed.entityType,
      primaryDomain: seed.primaryDomain,
      domains: seed.domains,
      summary: seed.summary,
      description: seed.description,
      region: seed.region,
      officialUrl: seed.officialUrl,
      verificationStatus: seed.verificationStatus,
      dataOrigin: seed.dataOrigin || 'editorial_curated',
      aliases: seed.aliases,
    });
    entityIdByCanonical.set(seed.canonicalId, entity.id);

    if (created && seed.locations) {
      for (const loc of seed.locations) {
        await db.insert(entityLocations).values({
          entityId: entity.id,
          region: loc.region,
          zone: loc.zone || null,
          cityTown: loc.cityTown || null,
          latitude: loc.latitude ?? null,
          longitude: loc.longitude ?? null,
          locationRole: loc.locationRole || 'primary',
        });
      }
    }
  }

  // Upsert canonical graph relationships
  const existingLinks = await db.select().from(entityLinks);
  const existingLinkKeys = new Set(
    existingLinks.map((l) => `${l.fromEntityId}:${l.toEntityId}:${l.relationType}`)
  );

  for (const link of CANONICAL_LINKS_SEED) {
    const fromId = entityIdByCanonical.get(link.from);
    const toId = entityIdByCanonical.get(link.to);
    if (!fromId || !toId) continue;

    const key = `${fromId}:${toId}:${link.relationType}`;
    if (!existingLinkKeys.has(key)) {
      await db.insert(entityLinks).values({
        fromEntityId: fromId,
        toEntityId: toId,
        relationType: link.relationType,
        weight: 88,
        evidenceSummary: link.evidenceSummary,
        sourceUrl: link.sourceUrl || null,
        verificationStatus: 'CORROBORATED',
      });
      existingLinkKeys.add(key);
    }
  }

  // Connect existing published knowledge_records, projects, and indicators into entity_source_evidence
  const [allRecords, allProjects, allIndicators] = await Promise.all([
    db.select().from(knowledgeRecords).where(and(eq(knowledgeRecords.reviewStatus, 'published'), ne(knowledgeRecords.dataOrigin, 'seed_reference'))),
    db.select().from(nationalProjects).where(and(eq(nationalProjects.verificationStatus, 'VERIFIED'), ne(nationalProjects.dataOrigin, 'seed_reference'))),
    db.select().from(economicIndicators).where(and(eq(economicIndicators.verificationStatus, 'VERIFIED'), ne(economicIndicators.dataOrigin, 'seed_reference'))),
  ]);

  for (const rec of allRecords) {
    await linkRecordToEntities({
      id: rec.id,
      title: rec.title,
      summary: rec.summary,
      domain: rec.domain,
      region: rec.region,
      sourceId: rec.sourceId,
    });
  }

  for (const proj of allProjects) {
    const haystack = `${proj.name} ${proj.description} ${proj.region} ${proj.sector}`;
    for (const seed of CANONICAL_ENTITY_SEEDS) {
      if (!seed.matchPatterns.some((rx) => rx.test(haystack))) continue;
      const entityId = entityIdByCanonical.get(seed.canonicalId);
      if (!entityId) continue;
      const existing = await db
        .select({ id: entitySourceEvidence.id })
        .from(entitySourceEvidence)
        .where(
          and(
            eq(entitySourceEvidence.entityId, entityId),
            eq(entitySourceEvidence.nationalProjectId, proj.id)
          )
        )
        .limit(1);
      if (existing.length === 0) {
        await db.insert(entitySourceEvidence).values({
          entityId,
          nationalProjectId: proj.id,
          roleInRecord: 'project_reference',
          confidence: 90,
        });
      }
    }
  }

  for (const ind of allIndicators) {
    const haystack = `${ind.label} ${ind.code} ${ind.notes || ''}`;
    for (const seed of CANONICAL_ENTITY_SEEDS) {
      if (!seed.matchPatterns.some((rx) => rx.test(haystack))) continue;
      const entityId = entityIdByCanonical.get(seed.canonicalId);
      if (!entityId) continue;
      const existing = await db
        .select({ id: entitySourceEvidence.id })
        .from(entitySourceEvidence)
        .where(
          and(
            eq(entitySourceEvidence.entityId, entityId),
            eq(entitySourceEvidence.economicIndicatorId, ind.id)
          )
        )
        .limit(1);
      if (existing.length === 0) {
        await db.insert(entitySourceEvidence).values({
          entityId,
          economicIndicatorId: ind.id,
          roleInRecord: 'indicator_reference',
          confidence: 92,
        });
      }
    }
  }

  // Seed commercial directory & strictly separated sponsored placement examples if empty
  const existingCommercial = await db.select({ id: commercialListings.id }).from(commercialListings).limit(1);
  if (existingCommercial.length === 0) {
    await db.insert(commercialListings).values([
      {
        slug: 'ethiopian-specialty-coffee-exporters-index',
        name: 'Ethiopian Specialty Coffee Traceability & Export Directory',
        listingType: 'exporter_supplier',
        tierRequired: 'KAKU_TRADE',
        sector: 'Coffee & Agriculture',
        region: 'Oromia & Sidama',
        summary:
          'Verified exporter registry index linking ECTA-licensed coffee washing stations, ECX grades, and Modjo corridor logistics providers.',
        websiteUrl: 'https://www.investethiopia.gov.et/',
        isSponsored: false,
        disclosureLabel: 'Commercial Trade Directory (Does not influence AI answers)',
        status: 'active',
        linkedEntityId: entityIdByCanonical.get('eth:commodity:arabica-coffee') ?? null,
      },
      {
        slug: 'hawassa-textile-apparel-manufacturing-desk',
        name: 'Hawassa Industrial Park Apparel & Textile Supply Desk',
        listingType: 'business_directory',
        tierRequired: 'KAKU_BUSINESS',
        sector: 'Manufacturing & Textiles',
        region: 'Sidama',
        summary:
          'Investor and B2B supplier readiness brief covering factory shed availability, effluent standards, and Djibouti rail transit.',
        websiteUrl: 'https://www.investethiopia.gov.et/',
        isSponsored: false,
        disclosureLabel: 'Verified Commercial Opportunity Listing',
        status: 'active',
        linkedEntityId: entityIdByCanonical.get('eth:project:hawassa-industrial-park') ?? null,
      },
      {
        slug: 'kaku-macro-fx-quarterly-dataset-api',
        name: 'KAKU Ethiopia Macro & FX Reform Time-Series Dataset API',
        listingType: 'dataset_api',
        tierRequired: 'KAKU_INVESTMENT',
        sector: 'Macroeconomics & Finance',
        region: 'National',
        summary:
          'Structured JSON/CSV API combining World Bank, IMF DataMapper, and National Bank of Ethiopia directive milestones.',
        isSponsored: false,
        disclosureLabel: 'Licensed Data Product',
        status: 'active',
        linkedEntityId: entityIdByCanonical.get('eth:org:national-bank-of-ethiopia') ?? null,
      },
      {
        slug: 'rift-valley-sustainable-eco-lodges-showcase',
        name: 'Ethiopian Highlands & Rift Valley Eco-Hospitality Showcase',
        listingType: 'sponsored_placement',
        tierRequired: 'KAKU_PUBLIC',
        sector: 'Tourism & Hospitality',
        region: 'Oromia & Amhara',
        summary:
          'Clearly disclosed hospitality showcase for eco-tourism operators serving Bale Mountains and Lalibela cultural circuits.',
        isSponsored: true,
        disclosureLabel: 'Sponsored Placement · Paid separately from KAKU factual rankings',
        status: 'active',
        linkedEntityId: entityIdByCanonical.get('eth:tourism:bale-mountains') ?? null,
      },
    ]);
  }

  graphSeededOnce = true;
}

const GENERIC_QUERY_TERMS = new Set([
  'ethiopia',
  'ethiopian',
  'national',
  'federal',
  'regional',
  'region',
  'ministry',
  'office',
  'commission',
  'authority',
  'service',
  'sector',
  'bank',
  'park',
  'port',
  'project',
  'research',
  'university',
  'center',
  'hub',
  'group',
  'policy',
  'reform',
  'program',
  'proclamation',
  'export',
  'exports',
  'trade',
  'dry',
  'city',
  'town',
  'eth',
  'et',
]);

export async function findGraphContextForQuery(query: string) {
  const normalizedQ = normalizeAlias(query);
  const paddedQ = ` ${normalizedQ} `;
  const qTokens = normalizedQ.split(/\s+/).filter((t) => t.length >= 2);

  const allAliases = await db.select().from(entityAliases);
  const matchedEntityIds = new Set<number>();

  for (const a of allAliases) {
    const aliasNorm = a.normalizedAlias;
    if (!aliasNorm || GENERIC_QUERY_TERMS.has(aliasNorm)) continue;

    // 1. Exact phrase boundary match on normalized query (handles multi-word entities, abbreviations, Amharic/Oromo)
    if (aliasNorm.length >= 3 && paddedQ.includes(` ${aliasNorm} `)) {
      matchedEntityIds.add(a.entityId);
      continue;
    }

    // 2. Exact token match or specific single-word alias prefix/contains (never generic words like "ethiopian")
    if (
      qTokens.some((tok) => {
        if (GENERIC_QUERY_TERMS.has(tok)) return false;
        if (aliasNorm === tok) return true;
        // Allow matching e.g. query token "yirgacheffe" -> alias "yirgacheffe & gedeo coffee highlands" or "lalibela"
        return tok.length >= 5 && aliasNorm.split(/\s+/).includes(tok);
      })
    ) {
      matchedEntityIds.add(a.entityId);
    }
  }

  if (matchedEntityIds.size === 0) {
    return {
      matchedEntities: [],
      connectedEntityIds: [],
      relationships: [],
      linkedRecordIds: [],
      linkedProjectIds: [],
      linkedIndicatorIds: [],
    };
  }

  const seedIds = Array.from(matchedEntityIds);
  const links = await db
    .select()
    .from(entityLinks)
    .where(or(inArray(entityLinks.fromEntityId, seedIds), inArray(entityLinks.toEntityId, seedIds)));

  const connectedSet = new Set<number>(seedIds);
  for (const l of links) {
    connectedSet.add(l.fromEntityId);
    connectedSet.add(l.toEntityId);
  }
  const connectedIds = Array.from(connectedSet);

  const [entityRows, evidenceRows] = await Promise.all([
    db.select().from(entities).where(inArray(entities.id, connectedIds)),
    db.select().from(entitySourceEvidence).where(inArray(entitySourceEvidence.entityId, connectedIds)),
  ]);

  const entityMap = new Map(entityRows.map((e) => [e.id, e]));

  return {
    matchedEntities: seedIds.map((id) => entityMap.get(id)).filter(Boolean),
    connectedEntityIds: connectedIds,
    relationships: links.map((l) => ({
      fromName: entityMap.get(l.fromEntityId)?.name || String(l.fromEntityId),
      fromDomain: entityMap.get(l.fromEntityId)?.primaryDomain || 'discovery',
      relationType: l.relationType,
      toName: entityMap.get(l.toEntityId)?.name || String(l.toEntityId),
      toDomain: entityMap.get(l.toEntityId)?.primaryDomain || 'discovery',
      evidenceSummary: l.evidenceSummary,
      sourceUrl: l.sourceUrl,
    })),
    linkedRecordIds: Array.from(
      new Set(evidenceRows.map((r) => r.knowledgeRecordId).filter((id): id is number => id !== null))
    ),
    linkedProjectIds: Array.from(
      new Set(evidenceRows.map((r) => r.nationalProjectId).filter((id): id is number => id !== null))
    ),
    linkedIndicatorIds: Array.from(
      new Set(evidenceRows.map((r) => r.economicIndicatorId).filter((id): id is number => id !== null))
    ),
  };
}

export async function getEntityDirectory(filters: {
  entityType?: string;
  domain?: string;
  q?: string;
}) {
  const conditions = [eq(entities.verificationStatus, 'VERIFIED')];
  if (filters.entityType && filters.entityType !== 'all') {
    conditions.push(eq(entities.entityType, filters.entityType));
  }
  if (filters.domain && filters.domain !== 'all') {
    conditions.push(eq(entities.primaryDomain, filters.domain));
  }

  const [entityRows, aliasRows, linkRows, evidenceRows] = await Promise.all([
    conditions.length
      ? db.select().from(entities).where(and(eq(entities.verificationStatus, 'VERIFIED'), ...conditions)).orderBy(entities.name)
      : db.select().from(entities).where(eq(entities.verificationStatus, 'VERIFIED')).orderBy(entities.name),
    db.select().from(entityAliases),
    db.select().from(entityLinks).where(eq(entityLinks.verificationStatus, 'VERIFIED')),
    db.select().from(entitySourceEvidence),
  ]);

  const rawQ = filters.q?.trim().toLowerCase() || '';
  const normQ = rawQ ? normalizeAlias(rawQ) : '';
  const filteredRows = rawQ
    ? entityRows.filter((e) => {
        if (
          e.name.toLowerCase().includes(rawQ) ||
          e.summary.toLowerCase().includes(rawQ) ||
          (e.region || '').toLowerCase().includes(rawQ)
        ) {
          return true;
        }
        return aliasRows.some(
          (a) =>
            a.entityId === e.id &&
            (a.alias.toLowerCase().includes(rawQ) ||
              (normQ.length >= 2 && a.normalizedAlias.includes(normQ)))
        );
      })
    : entityRows;

  return {
    entities: filteredRows.map((e) => ({
      ...e,
      aliases: aliasRows.filter((a) => a.entityId === e.id),
      connectionsCount: linkRows.filter((l) => l.fromEntityId === e.id || l.toEntityId === e.id).length,
      evidenceCount: evidenceRows.filter((ev) => ev.entityId === e.id).length,
    })),
    totalLinks: linkRows.length,
    totalAliases: aliasRows.length,
    totalEvidenceLinks: evidenceRows.length,
  };
}

export async function getEntityDetailBySlug(slug: string) {
  const [entity] = await db.select().from(entities).where(and(eq(entities.slug, slug), eq(entities.verificationStatus, 'VERIFIED'))).limit(1);
  if (!entity) return null;

  const [aliases, locations, links, evRows] = await Promise.all([
    db.select().from(entityAliases).where(eq(entityAliases.entityId, entity.id)),
    db.select().from(entityLocations).where(eq(entityLocations.entityId, entity.id)),
    db
      .select()
      .from(entityLinks)
      .where(and(eq(entityLinks.verificationStatus, 'VERIFIED'), or(eq(entityLinks.fromEntityId, entity.id), eq(entityLinks.toEntityId, entity.id)))),
    db.select().from(entitySourceEvidence).where(eq(entitySourceEvidence.entityId, entity.id)),
  ]);

  const relatedEntityIds = Array.from(
    new Set(links.flatMap((l) => [l.fromEntityId, l.toEntityId]).filter((id) => id !== entity.id))
  );
  const relatedEntities = relatedEntityIds.length
    ? await db.select().from(entities).where(and(eq(entities.verificationStatus, 'VERIFIED'), inArray(entities.id, relatedEntityIds)))
    : [];
  const relMap = new Map(relatedEntities.map((r) => [r.id, r]));

  const recIds = evRows.map((e) => e.knowledgeRecordId).filter((id): id is number => id !== null);
  const projIds = evRows.map((e) => e.nationalProjectId).filter((id): id is number => id !== null);
  const indIds = evRows.map((e) => e.economicIndicatorId).filter((id): id is number => id !== null);

  const [records, projects, indicators] = await Promise.all([
    recIds.length
      ? db
          .select({
            id: knowledgeRecords.id,
            slug: knowledgeRecords.slug,
            title: knowledgeRecords.title,
            summary: knowledgeRecords.summary,
            domain: knowledgeRecords.domain,
            verificationStatus: knowledgeRecords.verificationStatus,
            dataOrigin: knowledgeRecords.dataOrigin,
            sourceName: knowledgeRecords.sourceName,
            sourceUrl: knowledgeRecords.sourceUrl,
            publishedAt: knowledgeRecords.publishedAt,
          })
          .from(knowledgeRecords)
          .where(and(inArray(knowledgeRecords.id, recIds), eq(knowledgeRecords.reviewStatus, 'published')))
          .orderBy(desc(knowledgeRecords.publishedAt))
      : [],
    projIds.length ? db.select().from(nationalProjects).where(inArray(nationalProjects.id, projIds)) : [],
    indIds.length ? db.select().from(economicIndicators).where(inArray(economicIndicators.id, indIds)) : [],
  ]);

  return {
    entity,
    aliases,
    locations,
    connections: links.map((l) => {
      const isOutgoing = l.fromEntityId === entity.id;
      const peer = relMap.get(isOutgoing ? l.toEntityId : l.fromEntityId);
      return {
        id: l.id,
        direction: isOutgoing ? 'outgoing' : 'incoming',
        relationType: l.relationType,
        evidenceSummary: l.evidenceSummary,
        sourceUrl: l.sourceUrl,
        verificationStatus: l.verificationStatus,
        peerEntity: peer
          ? {
              id: peer.id,
              slug: peer.slug,
              name: peer.name,
              entityType: peer.entityType,
              primaryDomain: peer.primaryDomain,
            }
          : null,
      };
    }),
    linkedRecords: records,
    linkedProjects: projects,
    linkedIndicators: indicators,
  };
}

export async function getEthiopiaOpportunityGraph() {

  const [allEntities, allLinks] = await Promise.all([
    db.select().from(entities).where(eq(entities.verificationStatus, 'VERIFIED')),
    db.select().from(entityLinks),
  ]);

  const entityMap = new Map(allEntities.map((e) => [e.id, e]));
  const graphTypes = new Set([
    'national_challenge',
    'natural_asset',
    'economic_sector',
    'commodity_resource',
    'skill_labour_demand',
    'project',
    'infrastructure',
    'investment_opportunity',
    'climate_resilience',
    'government_institution',
  ]);

  const opportunityNodes = allEntities.filter((e) => graphTypes.has(e.entityType));
  const nodeIds = new Set(opportunityNodes.map((e) => e.id));

  const opportunityEdges = allLinks
    .filter((l) => nodeIds.has(l.fromEntityId) && nodeIds.has(l.toEntityId))
    .map((l) => ({
      id: l.id,
      fromId: l.fromEntityId,
      fromName: entityMap.get(l.fromEntityId)?.name || String(l.fromEntityId),
      fromType: entityMap.get(l.fromEntityId)?.entityType || 'unknown',
      relationType: l.relationType,
      toId: l.toEntityId,
      toName: entityMap.get(l.toEntityId)?.name || String(l.toEntityId),
      toType: entityMap.get(l.toEntityId)?.entityType || 'unknown',
      evidenceSummary: l.evidenceSummary,
      verificationStatus: l.verificationStatus,
    }));

  return {
    summary: {
      totalNodes: opportunityNodes.length,
      totalEdges: opportunityEdges.length,
      challengesCount: opportunityNodes.filter((n) => n.entityType === 'national_challenge' || n.entityType === 'climate_resilience').length,
      assetsCount: opportunityNodes.filter((n) => n.entityType === 'natural_asset' || n.entityType === 'commodity_resource').length,
      skillsCount: opportunityNodes.filter((n) => n.entityType === 'skill_labour_demand').length,
      opportunitiesCount: opportunityNodes.filter((n) => n.entityType === 'investment_opportunity').length,
    },
    nodes: opportunityNodes,
    edges: opportunityEdges,
    epistemicSynthesis: {
      documentedFacts: [
        'Arabica coffee, oilseeds, and cut flowers anchor Ethiopia’s goods exports (World Bank / ECTA).',
        'Hawassa Industrial Park and Modjo Dry Port are operational infrastructure nodes along the Addis–Djibouti logistics spine.',
        'Ethiopia transitioned to a market-determined Birr exchange rate in July 2024 alongside a $3.4B IMF ECF.',
      ],
      evidenceBasedInferences: [
        'Pairing Rift Valley horticultural surpluses with solar refrigeration and Modjo–Hawassa expressway access addresses documented cold-chain post-harvest losses.',
        'EU EUDR traceability and SEZ transition create structured demand for certified coffee Q-graders and industrial QA/maintenance TVET talent.',
      ],
      aiHypotheses: [
        'Decentralized solar-powered cold storage leased to Sidama/Oromia cooperative unions could improve export-grade recovery — requires on-site bankability and tariff modeling before capital deployment.',
      ],
      missingInformation: [
        'Verified woreda-level cold-storage utilization rates, private cooperative credit terms, and live private-sector vacancy totals remain uncollected.',
      ],
    },
    governanceGuardrail:
      'AI-generated opportunity hypotheses and commercial assumptions remain separated from VERIFIED national records and cannot auto-promote without human editorial review and primary evidence.',
  };
}
