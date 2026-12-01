import { and, desc, eq, ilike, inArray, ne, or, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';
import {
  commercialListings,
  domainProfiles,
  economicIndicators,
  entities,
  entitySourceEvidence,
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
    subtitle: 'People, languages, history, culture and geography',
    overview: 'Explore evidence-backed records about communities, languages, historical periods, cultural practices, heritage and physical geography. Individual claims appear only when their sources and scope are recorded.',
    highlights: ['People and community records', 'Language, history and cultural evidence', 'Geography and heritage records'],
    categories: [
      { id: 'all', label: 'All Discovery Topics' },
      { id: 'peoples_communities', label: 'Peoples & Communities' },
      { id: 'languages', label: 'Languages & Scripts' },
      { id: 'history', label: 'History & Archaeology' },
      { id: 'religion_beliefs', label: 'Religions & Beliefs' },
      { id: 'culture_arts', label: 'Culture, Food & Arts' },
      { id: 'geography_nature', label: 'Geography & Nature' },
    ],
    suggestedPrompts: [
      'What source-backed records are available about languages and scripts?',
      'Which historical claims have primary sources and independent corroboration?',
      'What cultural and heritage information has been reviewed and geographically scoped?',
    ],
  },
  {
    id: 'tourism',
    label: 'Tourism',
    subtitle: 'Evidence-reviewed destinations, heritage, nature and travel information',
    overview: 'Discover destination and travel records only when location, source, publication date and verification status are available. Current access, safety, opening hours and prices are not inferred.',
    highlights: ['Destination records with reviewed coordinates', 'Heritage and natural-site evidence', 'Source-backed access and travel information'],
    categories: [
      { id: 'all', label: 'All Tourism Topics' },
      { id: 'historical_cultural', label: 'Historical & Cultural' },
      { id: 'nature_wildlife', label: 'Nature & Wildlife' },
      { id: 'religious_heritage', label: 'Religious Heritage' },
      { id: 'ecotourism', label: 'Ecotourism & Adventure' },
      { id: 'travel_routes', label: 'Routes & Itineraries' },
      { id: 'travel_advisory', label: 'Advisories & Services' },
    ],
    suggestedPrompts: [
      'Which destinations currently have evidence-reviewed location records?',
      'What source-backed heritage and natural-site information is available?',
      'Which travel conditions are documented, and when were they last checked?',
    ],
    disclaimer: 'Travel information can change. Confirm current access, safety, transport, fees and availability with responsible sources before travelling.',
  },
  {
    id: 'economy',
    label: 'Economy',
    subtitle: 'Macroeconomic indicators, sectors, trade and economic policy',
    overview: 'Review dated economic indicators, sector information, trade records, monetary policy and forecasts with actual observations clearly separated from estimates and projections.',
    highlights: ['Source-linked indicators and reporting periods', 'Actuals separated from estimates and forecasts', 'Historical revisions preserved'],
    categories: [
      { id: 'all', label: 'All Economic Topics' },
      { id: 'macro_structure', label: 'Macroeconomy & Sector Structure' },
      { id: 'monetary_fx', label: 'Currency, FX & Inflation' },
      { id: 'external_trade', label: 'Exports, Imports & Trade' },
      { id: 'digital_finance', label: 'Financial & Digital Economy' },
    ],
    suggestedPrompts: [
      'Which dated macroeconomic indicators are available from traceable sources?',
      'Compare actual observations with published forecasts and explain the reporting periods.',
      'What source-backed evidence describes changes in trade and monetary policy?',
    ],
  },
  {
    id: 'business',
    label: 'Business & Trade',
    subtitle: 'Enterprises, suppliers, trade, logistics and market intelligence',
    overview: 'Find business and trade information from reviewed records. Directory listings, supplier claims, quotations and market information remain separate from independent editorial knowledge.',
    highlights: ['Evidence-reviewed business profiles', 'Source-backed trade and logistics records', 'Commercial claims separated from independent research'],
    categories: [
      { id: 'all', label: 'All Business Topics' },
      { id: 'commodities_trade', label: 'Commodities & Trade' },
      { id: 'logistics_customs', label: 'Logistics & Customs' },
      { id: 'enterprises', label: 'Enterprises & Finance' },
      { id: 'regulations', label: 'Licensing & Trade Rules' },
    ],
    suggestedPrompts: [
      'Which business listings have completed source and identity review?',
      'What evidence is available about export value chains and trade procedures?',
    ],
  },
  {
    id: 'investment',
    label: 'Investment',
    subtitle: 'Investment rules, institutions, opportunities and risks',
    overview: 'Review investment-related laws, regulatory notices, market information and project records with exact source documents, publication dates and geographic scope.',
    highlights: ['Source-linked legal and regulatory records', 'Investment opportunities distinguished from forecasts', 'Risks and evidence gaps disclosed'],
    categories: [
      { id: 'all', label: 'All Investment Topics' },
      { id: 'legal_procedures', label: 'Laws & Procedures' },
      { id: 'industrial_parks_sez', label: 'Industrial Parks & Special Zones' },
      { id: 'priority_sectors', label: 'Sector Information' },
      { id: 'risks_compliance', label: 'Risks & Compliance' },
    ],
    suggestedPrompts: [
      'Which current investment rules have an accessible primary source?',
      'What evidence supports each listed investment opportunity and risk?',
    ],
    disclaimer: 'Investment information is research context, not legal or financial advice. Confirm current rules with responsible institutions.',
  },
  {
    id: 'education',
    label: 'Education & Careers',
    subtitle: 'Education institutions, training, research and skills',
    overview: 'Explore verified institutional profiles, education programmes, research outputs, scholarships and workforce information. Institutional names and programme details are shown only when source-backed.',
    highlights: ['Institutional records with publisher attribution', 'Programme and admission information with dates', 'Research and workforce evidence'],
    categories: [
      { id: 'all', label: 'All Education Topics' },
      { id: 'universities', label: 'Higher Education' },
      { id: 'tvet_careers', label: 'TVET & Workforce Skills' },
      { id: 'research_institutes', label: 'Research' },
      { id: 'admissions_scholarships', label: 'Admissions & Scholarships' },
    ],
    suggestedPrompts: [
      'Which education institution profiles have current source evidence?',
      'What dated admission and scholarship information is available?',
    ],
  },
  {
    id: 'health',
    label: 'Health & Society',
    subtitle: 'Health systems, facilities, public health and society',
    overview: 'Review institutional, policy and statistical health information with source attribution and publication dates. KAKU does not provide individual diagnosis or treatment.',
    highlights: ['Health system and facility records', 'Public health and research evidence', 'Clear separation from personal medical advice'],
    categories: [
      { id: 'all', label: 'All Health Topics' },
      { id: 'health_system', label: 'Health Systems' },
      { id: 'hospitals_facilities', label: 'Facilities & Services' },
      { id: 'public_health_wash', label: 'Public Health & WASH' },
    ],
    suggestedPrompts: [
      'Which health system records have primary-source evidence?',
      'What public health research and statistics are available with dates and scope?',
    ],
    disclaimer: 'KAKU provides institutional and public health information only, not clinical diagnosis or individual medical advice.',
  },
  {
    id: 'living',
    label: 'Living & Working',
    subtitle: 'Public services, relocation, cities, housing and utilities',
    overview: 'Find practical information from reviewed public records. Procedures, fees, availability and private market costs are shown only when the source and current reporting date are clear.',
    highlights: ['Source-backed public service procedures', 'Reviewed city and locality records', 'Private costs separated from official fees'],
    categories: [
      { id: 'all', label: 'All Living Topics' },
      { id: 'permits_diaspora', label: 'Permits & Diaspora Services' },
      { id: 'cities_housing_transit', label: 'Cities, Housing & Transit' },
      { id: 'banking_digital', label: 'Banking, Mobile & Utilities' },
    ],
    suggestedPrompts: [
      'Which public service procedures have current official source documents?',
      'What city information is verified, and which details remain uncollected?',
    ],
  },
  {
    id: 'news',
    label: 'News & Developments',
    subtitle: 'Source-attributed national, regional, economic and policy developments',
    overview: 'Follow collected reports with publisher attribution, publication dates, source links and explicit distinction between reporting, analysis, disputed claims and confirmed facts.',
    highlights: ['Publisher attribution and source links', 'Conflicting claims remain visible', 'AI summaries remain pending review'],
    categories: [
      { id: 'all', label: 'All News Topics' },
      { id: 'source_ecosystem', label: 'Sources & Attribution' },
    ],
    suggestedPrompts: [
      'What recent reports are available from independently identified publishers?',
      'Which claims are disputed or await corroboration?',
    ],
  },
  {
    id: 'infrastructure',
    label: 'Infrastructure & Projects',
    subtitle: 'Energy, transport, aviation, water, telecom and project lifecycles',
    overview: 'Track infrastructure and project records through sourced lifecycle updates. Announcements, procurement, construction, delays and operational outcomes are kept distinct and historically versioned.',
    highlights: ['Project lifecycle and status history', 'Evidence-backed geographic coordinates', 'Actual outcomes separated from plans and forecasts'],
    categories: [
      { id: 'all', label: 'All Infrastructure Topics' },
      { id: 'energy_dams', label: 'Energy & Grid' },
      { id: 'transport_corridors', label: 'Rail, Roads & Logistics' },
      { id: 'aviation_telecom_urban', label: 'Aviation, Telecom & Urban Systems' },
    ],
    suggestedPrompts: [
      'Which infrastructure project records have a recent primary source?',
      'What evidence confirms construction progress or operational delivery?',
    ],
  },
  {
    id: 'government',
    label: 'Government & Policy',
    subtitle: 'Institutions, public administration, laws and policy',
    overview: 'Explore public institutions and policy records with exact documents, mandates, dates and geographic jurisdiction. Official statements are identified as primary sources, not automatically independent corroboration.',
    highlights: ['Institutional profiles with source attribution', 'Laws and policy records with dates', 'Jurisdiction and uncertainty clearly identified'],
    categories: [
      { id: 'all', label: 'All Governance Topics' },
      { id: 'institutions', label: 'Institutions & Public Bodies' },
      { id: 'laws_policies', label: 'Laws & Policies' },
      { id: 'portal_audit', label: 'Public Information Access' },
    ],
    suggestedPrompts: [
      'Which institutional mandates have current primary-source documents?',
      'What policy changes have dated source records and independent corroboration?',
    ],
  },
  {
    id: 'agriculture',
    label: 'Agriculture & Resources',
    subtitle: 'Crops, livestock, forestry, mining, water and natural resources',
    overview: 'Connect agricultural and natural-resource records to their source documents, reporting periods and geographic coverage. Production volumes, prices and forecasts are never inferred where data is missing.',
    highlights: ['Crop and livestock records with reporting periods', 'Natural resource and environmental evidence', 'Market data separated from estimates'],
    categories: [
      { id: 'all', label: 'All Agriculture & Resource Topics' },
      { id: 'export_crops', label: 'Crops & Trade' },
      { id: 'food_crops_livestock', label: 'Food Crops & Livestock' },
      { id: 'forestry_biodiversity', label: 'Forestry & Water' },
      { id: 'mining_minerals', label: 'Mining & Minerals' },
    ],
    suggestedPrompts: [
      'Which agricultural statistics have a dated source and geographic scope?',
      'What natural resource information is verified, and what remains unknown?',
    ],
  },
];;

export async function getRegionsDirectory() {
  const regions = (await db.select().from(ethiopiaRegions).where(eq(ethiopiaRegions.verificationStatus, 'VERIFIED')).orderBy(ethiopiaRegions.name)).filter(hasPublicFactualProvenance);
  return { regions };
}

export async function getRegionDetailBySlug(slug: string) {
  const [region] = await db
    .select()
    .from(ethiopiaRegions)
    .where(and(eq(ethiopiaRegions.slug, slug), eq(ethiopiaRegions.verificationStatus, 'VERIFIED')))
    .limit(1);
  if (!region || !hasPublicFactualProvenance(region)) return null;

  const shortName = region.name
    .replace(' Regional State', '')
    .replace(' City Administration', '')
    .replace(' Peoples’ Region', '');
  const pattern = `%${shortName}%`;

  const [profiles, records, projects, relatedEntities, relatedEntityEvidence] = await Promise.all([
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
        reportingPeriod: knowledgeRecords.reportingPeriod,
        geographicCoverage: knowledgeRecords.geographicCoverage,
        reviewStatus: knowledgeRecords.reviewStatus,
      })
      .from(knowledgeRecords)
      .where(and(eq(knowledgeRecords.reviewStatus, 'published'), ne(knowledgeRecords.dataOrigin, 'seed_reference'), ilike(knowledgeRecords.region, pattern)))
      .orderBy(desc(knowledgeRecords.publishedAt))
      .limit(20),
    db.select().from(nationalProjects).where(and(eq(nationalProjects.verificationStatus, 'VERIFIED'), ne(nationalProjects.dataOrigin, 'seed_reference'), ilike(nationalProjects.region, pattern))),
    db.select().from(entities).where(and(eq(entities.verificationStatus, 'VERIFIED'), ilike(entities.region, pattern))),
    db.select().from(entitySourceEvidence),
  ]);

  return {
    region,
    profiles: profiles.filter(hasPublicFactualProvenance),
    records: records.filter(hasPublicFactualProvenance),
    projects: projects.filter((project) => hasPublicFactualProvenance({
      sourceUrl: project.supportingSources?.[0]?.url,
      sourceName: project.sourcePublisher || project.supportingSources?.[0]?.name,
      sourcePublishedAt: project.sourcePublishedAt || project.supportingSources?.[0]?.publishedDate,
      geographicScope: project.geographicScope,
      verificationStatus: project.verificationStatus,
      dataOrigin: project.dataOrigin,
    })),
    entities: relatedEntities.filter((entity) =>
      relatedEntityEvidence.some((link) =>
        link.entityId === entity.id &&
        ((link.knowledgeRecordId !== null && records.some((record) => record.id === link.knowledgeRecordId && hasPublicFactualProvenance(record))) ||
         (link.nationalProjectId !== null && projects.some((project) => project.id === link.nationalProjectId && hasPublicFactualProvenance({
           sourceUrl: project.supportingSources?.[0]?.url,
           sourceName: project.sourcePublisher || project.supportingSources?.[0]?.name,
           sourcePublishedAt: project.sourcePublishedAt || project.supportingSources?.[0]?.publishedDate,
           geographicScope: project.geographicScope,
           verificationStatus: project.verificationStatus,
           dataOrigin: project.dataOrigin,
         }))))
      )
    ),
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

  const [profiles, allRecords, allEntities, allIndicators, allProjects, allLocations, allSources, listings, regions, allEntityEvidence] =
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
          geographicCoverage: knowledgeRecords.geographicCoverage,
          reviewStatus: knowledgeRecords.reviewStatus,
          entities: knowledgeRecords.entities,
        })
        .from(knowledgeRecords)
        .where(eq(knowledgeRecords.reviewStatus, 'published'))
        .orderBy(desc(knowledgeRecords.publishedAt), desc(knowledgeRecords.id))
        .limit(120),
      db.select().from(entities).where(and(eq(entities.verificationStatus, 'VERIFIED'), ne(entities.dataOrigin, 'seed_reference'))).orderBy(entities.name),
      db.select().from(economicIndicators).where(and(inArray(economicIndicators.verificationStatus, ['VERIFIED', 'PUBLISHED']), ne(economicIndicators.dataOrigin, 'seed_reference'))),
      db.select().from(nationalProjects).where(and(eq(nationalProjects.verificationStatus, 'VERIFIED'), ne(nationalProjects.dataOrigin, 'seed_reference'))).orderBy(desc(nationalProjects.lastVerifiedAt)),
      db.select().from(mapLocations).where(eq(mapLocations.verificationStatus, 'VERIFIED')),
      db.select().from(sources).orderBy(desc(sources.reliabilityScore)),
      db.select().from(commercialListings).where(and(eq(commercialListings.status, 'active'), eq(commercialListings.verificationStatus, 'VERIFIED'))),
      domain === 'discovery' || domain === 'tourism'
        ? db.select().from(ethiopiaRegions).orderBy(ethiopiaRegions.name)
        : Promise.resolve([]),
      db.select().from(entitySourceEvidence),
    ]);

  // Filter records relevant to this domain (including keyword matching for infrastructure/government/agriculture)
  const domainKeywordRegex: Record<string, RegExp> = {
    infrastructure: /gerd|dam|railway|airport|expressway|dry port|telecom|power|grid|energy|water|road/i,
    government: /ministry|nbe|national bank|eic|proclamation|directive|policy|parliament|government|reform|imf/i,
    agriculture: /coffee|arabica|wheat|teff|sesame|oilseed|flower|floriculture|agriculture|livestock|forest|mining|mineral/i,
  };

  const matchedRecords = allRecords.filter(hasPublicFactualProvenance).filter((r) => {
    if (r.domain === domain) return true;
    if (domainKeywordRegex[domain]) {
      return (
        recordDomainsToMatch.includes(r.domain) &&
        domainKeywordRegex[domain].test(`${r.title} ${r.summary}`)
      );
    }
    return false;
  });

  const evidenceBackedEntityIds = new Set(
    allEntityEvidence
      .filter((link) => {
        const linkedKnowledge = link.knowledgeRecordId !== null &&
          matchedRecords.some((record) => record.id === link.knowledgeRecordId);
        const linkedProject = link.nationalProjectId !== null &&
          allProjects.some((project) => project.id === link.nationalProjectId && hasPublicFactualProvenance({
            sourceUrl: project.supportingSources?.[0]?.url,
            sourceName: project.sourcePublisher || project.supportingSources?.[0]?.name,
            sourcePublishedAt: project.sourcePublishedAt || project.supportingSources?.[0]?.publishedDate,
            geographicScope: project.geographicScope,
            verificationStatus: project.verificationStatus,
            dataOrigin: project.dataOrigin,
          }));
        const linkedIndicator = link.economicIndicatorId !== null &&
          allIndicators.some((indicator) => indicator.id === link.economicIndicatorId && hasPublicFactualProvenance(indicator));
        return linkedKnowledge || linkedProject || linkedIndicator;
      })
      .map((link) => link.entityId),
  );
  const matchedEntities = allEntities.filter(
    (entity) => evidenceBackedEntityIds.has(entity.id) &&
      (entity.primaryDomain === domain || (Array.isArray(entity.domains) && entity.domains.includes(domain)))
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
  const matchedIndicators = allIndicators.filter(hasPublicFactualProvenance).filter((i) => relevantIndCats.includes(i.category));

  // Relevant map markers for domain
  const mapMarkers = [
    ...profiles
      .filter((p) => hasPublicFactualProvenance(p) && typeof p.latitude === 'number' && typeof p.longitude === 'number')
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
      .filter((p) => hasPublicFactualProvenance({
        sourceUrl: p.supportingSources?.[0]?.url,
        sourceName: p.sourcePublisher || p.supportingSources?.[0]?.name,
        sourcePublishedAt: p.sourcePublishedAt || p.supportingSources?.[0]?.publishedDate,
        geographicScope: p.geographicScope,
        verificationStatus: p.verificationStatus,
        dataOrigin: p.dataOrigin,
      }))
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
        sourceName: p.sourcePublisher || p.supportingSources?.[0]?.name,
        sourceUrl: p.supportingSources?.[0]?.url,
        verificationStatus: p.verificationStatus,
      })),
    ...allLocations
      .filter(hasPublicFactualProvenance)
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
      ? listings.filter(hasPublicFactualProvenance)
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
    regions: regions.filter(hasPublicFactualProvenance),
    commercialListings: relevantCommercial,
    sourcesCount: allSources.filter((s) => s.isActive).length,
    liveRecordsCount: matchedRecords.filter((r) => r.dataOrigin === 'live_collected').length,
  };
}
