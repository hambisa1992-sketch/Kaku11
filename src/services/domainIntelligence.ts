import { and, desc, eq, ilike, inArray, ne, or, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  commercialListings,
  domainProfiles,
  economicIndicators,
  entities,
  ethiopiaRegions,
  knowledgeRecords,
  mapLocations,
  nationalProjects,
  sources,
} from '../db/schema.ts';

export interface DomainDefinition {
  id: string;
  label: string;
  subtitle: string;
  overview: string;
  highlights: string[];
  categories: Array<{ id: string; label: string }>;
  suggestedPrompts: string[];
  disclaimer?: string;
}

export const DOMAIN_DEFINITIONS: DomainDefinition[] = [
  {
    id: 'discovery',
    label: 'Discovery & Culture',
    subtitle: 'Ethiopian Peoples, Languages, History, Religions, Culture & Geography Encyclopedia',
    overview:
      'Authoritative national discovery encyclopedia connecting Ethiopia’s diverse communities (80+ constitutionally recognized nations, nationalities, and peoples), Afroasiatic and Nilo-Saharan languages, ancient civilizations, religious traditions, living culture, physical geography, and all 12 regional states and 2 chartered cities.',
    highlights: [
      '12 Regional States & 2 Chartered Cities structured with administrative hierarchy',
      'Preserves distinction between ethnic communities, linguistic families, and federal regions',
      'Never treats historical census counts as current population figures or stereotypes',
    ],
    categories: [
      { id: 'all', label: 'All Encyclopedia Sections' },
      { id: 'peoples_communities', label: 'Peoples & Communities' },
      { id: 'languages', label: 'Languages & Scripts' },
      { id: 'history', label: 'History & Archaeology' },
      { id: 'religion_beliefs', label: 'Religions & Beliefs' },
      { id: 'culture_arts', label: 'Culture, Food & Arts' },
      { id: 'geography_nature', label: 'Geography & Nature' },
    ],
    suggestedPrompts: [
      'Explain Ethiopia’s major language families, Ge’ez script, and Qubee orthography.',
      'Summarize Ethiopia’s historical periods from D’mt and Aksum to Lalibela, Gondar, and Adwa.',
      'How do coffee ceremonies, regional cuisines, and UNESCO-listed cultural traditions connect across Ethiopia?',
    ],
  },
  {
    id: 'tourism',
    label: 'Tourism',
    subtitle: 'National Destination Discovery, Heritage Circuits, Nature & Travel Advisories',
    overview:
      'Comprehensive regional and thematic travel discovery across Ethiopia—covering UNESCO cultural and natural heritage, highland national parks, Rift Valley crater lakes, rock-hewn sanctuaries, adventure circuits, and official access corridors.',
    highlights: [
      'Multi-destination regional directories (Oromia, Amhara, Tigray, Sidama, South Ethiopia, Afar, Harari, Addis Ababa)',
      'Verified geographic coordinates paired with the interactive Ethiopia Intelligence Map',
      'Zero fabricated hotels, tour prices, or unverified opening hours',
    ],
    categories: [
      { id: 'all', label: 'All Destinations' },
      { id: 'historical_cultural', label: 'Historical & Cultural' },
      { id: 'nature_wildlife', label: 'Nature & Wildlife' },
      { id: 'religious_heritage', label: 'Religious Heritage' },
      { id: 'ecotourism', label: 'Ecotourism & Adventure' },
      { id: 'travel_routes', label: 'Routes & Itineraries' },
      { id: 'travel_advisory', label: 'Advisories & Services' },
    ],
    suggestedPrompts: [
      'What are the top documented destinations in Oromia including Bale Mountains, Sof Omar, Bishoftu, and Jimma?',
      'Compare Ethiopia’s Northern Historical Route and Southern Rift Valley & Coffee Circuit.',
      'Which Ethiopian sites are inscribed on the UNESCO World Heritage List?',
    ],
    disclaimer:
      'Visitor Advisory Notice: Private hotel rates, local guide fees, and regional road security conditions change frequently and are never invented on KAKU. Always verify current travel advisories and book through licensed Ethiopian operators.',
  },
  {
    id: 'economy',
    label: 'Economy',
    subtitle: 'Macroeconomic Indicators, Sector Structure, FX Reform, Trade & Inflation Intelligence',
    overview:
      'Tracks Ethiopia’s macroeconomic fundamentals—GDP growth, nominal GDP, GDP per capita, agriculture/industry/services shares, exports vs imports, monetary & exchange-rate reform, IMF ECF milestones, and explicit separation of actual vs forecast vs pending official data.',
    highlights: [
      'Live World Bank Open Data & IMF DataMapper API indicators clearly separated from baseline notes',
      'Explicit distinction between historical actuals, WEO forecasts, and pending ESS domestic portal feeds',
      'Connected directly to NBE July 2024 FX reform directives and cross-source corroboration',
    ],
    categories: [
      { id: 'all', label: 'All Economic Pillars' },
      { id: 'macro_structure', label: 'Macro & Sector Structure' },
      { id: 'monetary_fx', label: 'Currency, FX & Inflation' },
      { id: 'external_trade', label: 'Exports, Imports & Trade' },
      { id: 'digital_finance', label: 'Financial & Digital Economy' },
    ],
    suggestedPrompts: [
      'Compare official and independent perspectives on Ethiopia’s July 2024 exchange rate reform.',
      'What are Ethiopia’s agriculture, industry, and services shares of GDP according to World Bank data?',
      'Explain Ethiopia’s IMF Extended Credit Facility ($3.4B) and inflation outlook.',
    ],
  },
  {
    id: 'business',
    label: 'Business & Trade',
    subtitle: 'Enterprises, Commodity Exchange, Export Corridors, Logistics & Market Intelligence',
    overview:
      'Connects Ethiopian export value chains, the Ethiopia Commodity Exchange (ECX), multimodal dry-port logistics (Modjo & Dire Dawa), customs procedures, and major domestic enterprises—while strictly isolating paid commercial listings from factual AI answers.',
    highlights: [
      'Links agricultural & industrial suppliers with customs, NBE FX retention, and rail/dry-port corridors',
      'Commercial directory entries are strictly separated from editorial verification and RAG ranking',
    ],
    categories: [
      { id: 'all', label: 'All Business Pillars' },
      { id: 'commodities_trade', label: 'Commodities & ECX' },
      { id: 'logistics_customs', label: 'Logistics, Dry Ports & Customs' },
      { id: 'enterprises', label: 'Major Enterprises & Banking' },
      { id: 'regulations', label: 'Licensing & Trade Rules' },
    ],
    suggestedPrompts: [
      'How do Ethiopian coffee exporters operate between ECX, ECTA traceability, and direct export?',
      'Explain how Modjo Dry Port and the Addis–Djibouti railway serve Ethiopian importers and exporters.',
    ],
  },
  {
    id: 'investment',
    label: 'Investment',
    subtitle: 'Investment Proclamation 1180/2020, EIC Licensing, Industrial Parks, SEZs & Risks',
    overview:
      'Investment intelligence hub covering Ethiopia’s negative-list market access framework under Proclamation No. 1180/2020 and Regulation No. 474/2020, Ethiopian Investment Commission (EIC) licensing, Special Economic Zones (SEZs), priority growth sectors, and risk factors.',
    highlights: [
      'Distinguishes official government statutory rules from KAKU analytical context',
      'Covers Hawassa, Bole Lemi, Adama, and Dire Dawa Free Trade Zone frameworks',
    ],
    categories: [
      { id: 'all', label: 'All Investment Topics' },
      { id: 'legal_procedures', label: 'Laws & EIC Procedures' },
      { id: 'industrial_parks_sez', label: 'Industrial Parks & SEZs' },
      { id: 'priority_sectors', label: 'Priority Sectors' },
      { id: 'risks_compliance', label: 'FX, Risks & Compliance' },
    ],
    suggestedPrompts: [
      'How can a foreign investor establish a company in Ethiopia under Proclamation No. 1180/2020?',
      'Explain Hawassa Industrial Park and Ethiopia’s Special Economic Zone framework.',
    ],
    disclaimer:
      'Investment Informational Notice: Regulatory summaries on KAKU provide research context only and do not constitute legal counsel or investment advice. Always verify active directives with EIC and NBE.',
  },
  {
    id: 'education',
    label: 'Education & Careers',
    subtitle: 'Public Universities, TVET System, Research Institutes, Scholarships & Skills',
    overview:
      'Directory and analysis of Ethiopia’s higher education ecosystem (45+ public universities led by Addis Ababa University, Jimma, Hawassa, Bahir Dar, Mekelle, Haramaya, ASTU), TVET workforce training, agricultural & health research centers, and verified admission/scholarship channels.',
    highlights: [
      'Tracks autonomous university governance reforms and Crossref scholarly research outputs',
      'Advises verifying active scholarship windows directly with host institutions and ETA',
    ],
    categories: [
      { id: 'all', label: 'All Education Topics' },
      { id: 'universities', label: 'Public Universities' },
      { id: 'tvet_careers', label: 'TVET & Workforce Skills' },
      { id: 'research_institutes', label: 'Research Institutes' },
      { id: 'admissions_scholarships', label: 'Admissions & Scholarships' },
    ],
    suggestedPrompts: [
      'Profile Ethiopia’s flagship public research universities and autonomous governance at AAU.',
      'How do TVET programs and agricultural research institutes like EIAR support Ethiopia’s workforce?',
    ],
  },
  {
    id: 'health',
    label: 'Health & Society',
    subtitle: 'Healthcare Tiers, Referral Hospitals, EPHI, Public Health & WASH Intelligence',
    overview:
      'Institutional health intelligence covering Ethiopia’s three-tier healthcare delivery architecture, the Health Extension Program, major federal & regional referral hospitals, EPHI public health programs, and water/sanitation indicators.',
    highlights: [
      'Connected to live WHO RSS monitoring and peer-reviewed Ethiopian medical research via Crossref',
      'Strictly institutional & educational public health data — never medical advice',
    ],
    categories: [
      { id: 'all', label: 'All Health Topics' },
      { id: 'health_system', label: 'Healthcare System & HEP' },
      { id: 'hospitals_facilities', label: 'Referral Hospitals & Centers' },
      { id: 'public_health_wash', label: 'Public Health & WASH' },
    ],
    suggestedPrompts: [
      'How is Ethiopia’s three-tier healthcare system structured across health posts, general hospitals, and referral hospitals?',
      'What roles do the Ethiopian Public Health Institute (EPHI) and WHO play in Ethiopia?',
    ],
    disclaimer:
      'Medical & Public Health Disclaimer: KAKU Ethiopia publishes institutional, policy, and statistical health information only. It never provides clinical diagnosis, medical treatment, or individual health advice.',
  },
  {
    id: 'living',
    label: 'Living & Working',
    subtitle: 'Relocation, Work Permits, Cities, Housing Districts, Banking & Mobile Services',
    overview:
      'Practical, dated, source-linked intelligence for citizens, researchers, international professionals, and the Ethiopian diaspora navigating residency/work permits, Ethiopian Origin ID (Yellow Card), banking, Telebirr/M-Pesa digital services, urban transit, and utilities.',
    highlights: [
      'Explicitly separates verified official procedures from variable private market costs',
      'Covers Addis Ababa, Hawassa, Adama, Bahir Dar, and Dire Dawa urban living fundamentals',
    ],
    categories: [
      { id: 'all', label: 'All Living Guides' },
      { id: 'permits_diaspora', label: 'Permits & Diaspora ID' },
      { id: 'cities_housing_transit', label: 'Cities, Housing & Transit' },
      { id: 'banking_digital', label: 'Banking, Mobile & Utilities' },
    ],
    suggestedPrompts: [
      'What practical steps apply to work permits, residency, and digital payments when living in Addis Ababa?',
      'How do Telebirr, M-Pesa Ethiopia, and commercial banks support everyday payments in Ethiopia?',
    ],
  },
  {
    id: 'news',
    label: 'News & Developments',
    subtitle: 'Multi-Source National, Regional, Economic, Infrastructure & Policy Monitoring',
    overview:
      'Real-time news and institutional development monitoring across Ethiopian official agencies (ENA, NBE), independent business press (Addis Fortune, Capital Ethiopia, Ethiopian Monitor, AllAfrica), and international media (BBC, DW, Al Jazeera, UN News, WHO)—strictly attributing summaries and highlighting disputes.',
    highlights: [
      'Metadata & brief summary storage respecting copyright and publisher attribution',
      'Cross-source wire-echo deduplication and conflicting claim flags',
    ],
    categories: [
      { id: 'all', label: 'All News Feeds' },
      { id: 'source_ecosystem', label: 'Media & Attribution Policy' },
    ],
    suggestedPrompts: [
      'Summarize recent verified economic, energy, and regional news developments in Ethiopia.',
      'How does KAKU separate official announcements from independent Ethiopian and international reporting?',
    ],
  },
  {
    id: 'infrastructure',
    label: 'Infrastructure & Projects',
    subtitle: 'Energy Dams, Standard Gauge Rail, Expressways, Aviation Hubs, Dry Ports & Telecom',
    overview:
      'Dedicated infrastructure intelligence combining tracked national mega-projects (GERD, Koysha, Addis–Djibouti Railway, Modjo–Hawassa Expressway, Hawassa Industrial Park, Bishoftu Greenfield Airport) with energy, dry-port, water, and 5G telecom backbone profiles.',
    highlights: [
      'Controlled lifecycle statuses separating Announced/Procurement from Under Construction and Operational',
      'Integrated directly with verified project coordinates on the Ethiopia Intelligence Map',
    ],
    categories: [
      { id: 'all', label: 'All Infrastructure' },
      { id: 'energy_dams', label: 'Hydropower & Grid' },
      { id: 'transport_corridors', label: 'Rail, Roads & Dry Ports' },
      { id: 'aviation_telecom_urban', label: 'Aviation, Telecom & Urban' },
    ],
    suggestedPrompts: [
      'What is the verified status and regional grid role of GERD and Koysha hydroelectric projects?',
      'Explain Ethiopia’s transport backbone across the Addis–Djibouti railway, Modjo–Hawassa expressway, and Bishoftu airport.',
    ],
  },
  {
    id: 'government',
    label: 'Government & Policy',
    subtitle: 'Federal Institutions, Ministries, Proclamations, Policies & Portal Reachability',
    overview:
      'Institutional and public policy guide mapping Ethiopia’s constitutional federal-regional structure, regulatory mandates (NBE, EIC, MoF, ESS, ECTA, MoTRI), landmark economic and investment laws, and transparent portal reachability diagnostics.',
    highlights: [
      'Maps statutory mandates without partisan commentary',
      'Transparently documents which government portals expose live feeds vs cloud-unreachable domains',
    ],
    categories: [
      { id: 'all', label: 'All Governance Topics' },
      { id: 'institutions', label: 'Federal & Regional Bodies' },
      { id: 'laws_policies', label: 'Proclamations & Reforms' },
      { id: 'portal_audit', label: 'Official Portal Audit' },
    ],
    suggestedPrompts: [
      'Explain the institutional roles of NBE, EIC, Ministry of Finance, and Ethiopian Statistical Service.',
      'What key proclamations govern foreign investment, SEZs, and capital markets in Ethiopia?',
    ],
  },
  {
    id: 'agriculture',
    label: 'Agriculture & Resources',
    subtitle: 'Arabica Coffee, Oilseeds, Horticulture, Cereals, Livestock, Forestry, Mining & Water',
    overview:
      'Connects Ethiopia’s agricultural backbone (employing the majority of citizens and generating leading goods exports) with natural resources, river basins, mineral reserves, climate-resilient agronomy research (EIAR), and export corridors.',
    highlights: [
      'Links regional highland coffee (Oromia, Sidama, Gedeo, Jimma) to ECTA, ECX, Modjo Dry Port, and World Bank trade data',
      'Covers irrigated wheat, teff, sesame/oilseeds, livestock, floriculture, mining, and biodiversity',
    ],
    categories: [
      { id: 'all', label: 'All Resource Pillars' },
      { id: 'export_crops', label: 'Coffee & Export Crops' },
      { id: 'food_crops_livestock', label: 'Cereals & Livestock' },
      { id: 'forestry_biodiversity', label: 'Forestry & Water' },
      { id: 'mining_minerals', label: 'Mining & Minerals' },
    ],
    suggestedPrompts: [
      'Connect Ethiopian Arabica coffee across growing regions, EIAR research, ECX/ECTA regulation, and export logistics.',
      'What are Ethiopia’s major non-coffee agricultural exports, livestock resources, and mining sectors?',
    ],
  },
];

export async function getRegionsDirectory() {
  const regions = await db.select().from(ethiopiaRegions).where(eq(ethiopiaRegions.verificationStatus, 'VERIFIED')).orderBy(ethiopiaRegions.name);
  return { regions };
}

export async function getRegionDetailBySlug(slug: string) {
  const [region] = await db
    .select()
    .from(ethiopiaRegions)
    .where(and(eq(ethiopiaRegions.slug, slug), eq(ethiopiaRegions.verificationStatus, 'VERIFIED')))
    .limit(1);
  if (!region) return null;

  const shortName = region.name
    .replace(' Regional State', '')
    .replace(' City Administration', '')
    .replace(' Peoples’ Region', '');
  const pattern = `%${shortName}%`;

  const [profiles, records, projects, relatedEntities] = await Promise.all([
    db.select().from(domainProfiles).where(and(eq(domainProfiles.verificationStatus, 'VERIFIED'), ne(domainProfiles.dataOrigin, 'seed_reference'), ilike(domainProfiles.region, pattern))),
    db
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
      .where(and(eq(knowledgeRecords.reviewStatus, 'published'), ne(knowledgeRecords.dataOrigin, 'seed_reference'), ilike(knowledgeRecords.region, pattern)))
      .orderBy(desc(knowledgeRecords.publishedAt))
      .limit(20),
    db.select().from(nationalProjects).where(and(eq(nationalProjects.verificationStatus, 'VERIFIED'), ne(nationalProjects.dataOrigin, 'seed_reference'), ilike(nationalProjects.region, pattern))),
    db.select().from(entities).where(and(eq(entities.verificationStatus, 'VERIFIED'), ilike(entities.region, pattern))),
  ]);

  return {
    region,
    profiles,
    records,
    projects,
    entities: relatedEntities,
  };
}

export async function getDomainIntelligenceBundle(domainId: string) {
  const def = DOMAIN_DEFINITIONS.find((d) => d.id === domainId) || DOMAIN_DEFINITIONS[0];
  const domain = def.id;

  // Map related knowledge_records domain tags for the 3 newly dedicated domains
  const recordDomainsToMatch =
    domain === 'infrastructure'
      ? ['infrastructure', 'economy', 'investment', 'news']
      : domain === 'government'
        ? ['government', 'economy', 'investment', 'news']
        : domain === 'agriculture'
          ? ['agriculture', 'business', 'economy']
          : [domain];

  const [profiles, allRecords, allEntities, allIndicators, allProjects, allLocations, allSources, listings, regions] =
    await Promise.all([
      db.select().from(domainProfiles).where(and(eq(domainProfiles.domain, domain), eq(domainProfiles.verificationStatus, 'VERIFIED'), ne(domainProfiles.dataOrigin, 'seed_reference'))).orderBy(domainProfiles.id),
      db
        .select({
          id: knowledgeRecords.id,
          slug: knowledgeRecords.slug,
          title: knowledgeRecords.title,
          summary: knowledgeRecords.summary,
          content: knowledgeRecords.content,
          domain: knowledgeRecords.domain,
          recordType: knowledgeRecords.recordType,
          verificationStatus: knowledgeRecords.verificationStatus,
          dataOrigin: knowledgeRecords.dataOrigin,
          isSeedData: knowledgeRecords.isSeedData,
          language: knowledgeRecords.language,
          region: knowledgeRecords.region,
          sourceName: knowledgeRecords.sourceName,
          sourceUrl: knowledgeRecords.sourceUrl,
          publishedAt: knowledgeRecords.publishedAt,
          reportingPeriod: knowledgeRecords.reportingPeriod,
          entities: knowledgeRecords.entities,
        })
        .from(knowledgeRecords)
        .where(eq(knowledgeRecords.reviewStatus, 'published'))
        .orderBy(desc(knowledgeRecords.publishedAt), desc(knowledgeRecords.id))
        .limit(120),
      db.select().from(entities).where(eq(entities.verificationStatus, 'VERIFIED')).orderBy(entities.name),
      db.select().from(economicIndicators).where(and(eq(economicIndicators.verificationStatus, 'VERIFIED'), ne(economicIndicators.dataOrigin, 'seed_reference'))),
      db.select().from(nationalProjects).where(and(eq(nationalProjects.verificationStatus, 'VERIFIED'), ne(nationalProjects.dataOrigin, 'seed_reference'))).orderBy(desc(nationalProjects.lastVerifiedAt)),
      db.select().from(mapLocations).where(eq(mapLocations.verificationStatus, 'VERIFIED')),
      db.select().from(sources).orderBy(desc(sources.reliabilityScore)),
      db.select().from(commercialListings).where(and(eq(commercialListings.status, 'active'), eq(commercialListings.verificationStatus, 'VERIFIED'))),
      domain === 'discovery' || domain === 'tourism'
        ? db.select().from(ethiopiaRegions).orderBy(ethiopiaRegions.name)
        : Promise.resolve([]),
    ]);

  // Filter records relevant to this domain (including keyword matching for infrastructure/government/agriculture)
  const domainKeywordRegex: Record<string, RegExp> = {
    infrastructure: /gerd|dam|railway|airport|expressway|dry port|telecom|power|grid|energy|water|road/i,
    government: /ministry|nbe|national bank|eic|proclamation|directive|policy|parliament|government|reform|imf/i,
    agriculture: /coffee|arabica|wheat|teff|sesame|oilseed|flower|floriculture|agriculture|livestock|forest|mining|mineral/i,
  };

  const matchedRecords = allRecords.filter((r) => {
    if (r.domain === domain) return true;
    if (domainKeywordRegex[domain]) {
      return (
        recordDomainsToMatch.includes(r.domain) &&
        domainKeywordRegex[domain].test(`${r.title} ${r.summary}`)
      );
    }
    return false;
  });

  const matchedEntities = allEntities.filter(
    (e) => e.primaryDomain === domain || (Array.isArray(e.domains) && e.domains.includes(domain))
  );

  // Relevant economic indicators per domain
  const indicatorCategoryFilter: Record<string, string[]> = {
    economy: ['macro', 'monetary', 'trade', 'investment', 'agriculture', 'industry', 'services'],
    business: ['trade', 'macro', 'industry', 'services'],
    investment: ['investment', 'macro', 'industry'],
    agriculture: ['agriculture', 'trade', 'macro'],
    discovery: ['macro'],
    infrastructure: ['macro', 'investment', 'industry'],
    government: ['macro', 'monetary', 'investment'],
  };
  const relevantIndCats = indicatorCategoryFilter[domain] || ['macro'];
  const matchedIndicators = allIndicators.filter((i) => relevantIndCats.includes(i.category));

  // Relevant map markers for domain
  const mapMarkers = [
    ...profiles
      .filter((p) => typeof p.latitude === 'number' && typeof p.longitude === 'number')
      .map((p) => ({
        id: `prof-${p.id}`,
        name: p.title,
        category: domain === 'tourism' ? 'tourism' : 'region_capital',
        sector: p.subcategory,
        status: p.verificationStatus,
        region: p.region,
        latitude: p.latitude!,
        longitude: p.longitude!,
        summary: p.summary,
        sourceName: p.sourceName,
        sourceUrl: p.sourceUrl,
        verificationStatus: p.verificationStatus,
      })),
    ...allProjects
      .filter(
        (p) =>
          domain === 'infrastructure' ||
          domain === 'economy' ||
          domain === 'investment' ||
          (domain === 'business' && (p.sector === 'railway' || p.sector === 'industrial_park' || p.sector === 'road'))
      )
      .map((p) => ({
        id: `project-${p.id}`,
        name: p.name,
        category: 'project',
        sector: p.sector,
        status: p.status,
        region: p.region,
        latitude: p.latitude,
        longitude: p.longitude,
        summary: p.description,
        sourceName: p.supportingSources?.[0]?.name || p.responsibleOrg,
        sourceUrl: p.supportingSources?.[0]?.url || 'https://www.ena.et/web/eng',
        verificationStatus: p.verificationStatus,
      })),
    ...allLocations
      .filter((l) => {
        if (domain === 'tourism') return l.category === 'tourism';
        if (domain === 'discovery') return l.category === 'region_capital' || l.category === 'tourism';
        if (domain === 'agriculture') return l.category === 'agriculture';
        if (domain === 'business' || domain === 'investment')
          return l.category === 'industrial_park' || l.category === 'business_hub';
        return false;
      })
      .map((l) => ({
        id: `loc-${l.id}`,
        name: l.name,
        category: l.category,
        sector: l.category,
        status: 'Verified Location',
        region: l.region,
        latitude: l.latitude,
        longitude: l.longitude,
        summary: l.summary,
        sourceName: l.sourceName,
        sourceUrl: l.sourceUrl,
        verificationStatus: 'PUBLISHED',
      })),
  ];

  // Relevant commercial directory entries (strictly isolated & displayed only on business/investment/tourism)
  const relevantCommercial =
    domain === 'business' || domain === 'investment' || domain === 'tourism'
      ? listings
      : [];

  return {
    definition: def,
    profiles,
    records: matchedRecords,
    entities: matchedEntities,
    indicators: matchedIndicators,
    projects:
      domain === 'infrastructure' || domain === 'economy' || domain === 'investment' || domain === 'business'
        ? allProjects
        : [],
    mapMarkers,
    regions,
    commercialListings: relevantCommercial,
    sourcesCount: allSources.filter((s) => s.isActive).length,
    liveRecordsCount: matchedRecords.filter((r) => r.dataOrigin === 'live_collected').length,
  };
}
