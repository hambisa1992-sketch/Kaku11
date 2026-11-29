import { and, count, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  claimEvidence,
  economicIndicators,
  knowledgeRecords,
  mapLocations,
  nationalProjects,
  sources,
} from '../db/schema.ts';
import { sha256 } from '../lib/security.ts';
import { ensureCanonicalKnowledgeGraph } from './knowledgeGraph.ts';
import { ensureCorroboratedClaimsBaseline } from './corroboration.ts';
import { ensurePhase3BDomainData } from './domainIntelligence.ts';
import { ensureNationalMemoryBaseline } from './nationalMemory.ts';
import { ensureCityIntelligenceSeed } from './cityIntelligence.ts';
import { ensureNationalAssetsSeed } from './nationalAssets.ts';
import { ensureInternationalBenchmarksSeed } from './internationalBenchmark.ts';
import { ensureNationalObservatorySeed } from './nationalObservatory.ts';
import { ensureJobsSkillsSeed } from './jobsSkillsIntelligence.ts';
import { ensurePublicServicesSeed } from './publicServices.ts';
import { ensureClimateResilienceSeed } from './climateResilience.ts';
import { ensureMarketIntelligenceSeed } from './marketIntelligence.ts';

async function ensurePhase3DData(): Promise<void> {
  await ensureNationalMemoryBaseline();
  await ensureCityIntelligenceSeed();
  await ensureNationalAssetsSeed();
  await ensureInternationalBenchmarksSeed();
  await ensureNationalObservatorySeed();
  await ensureJobsSkillsSeed();
  await ensurePublicServicesSeed();
  await ensureClimateResilienceSeed();
  await ensureMarketIntelligenceSeed();
}

let seededOnce = false;

const REGISTERED_SOURCES = [
  {
    name: 'World Bank Open Data — Ethiopia',
    domain: 'api.worldbank.org',
    feedUrl:
      'https://api.worldbank.org/v2/country/ETH/indicator/NY.GDP.MKTP.KD.ZG?format=json&per_page=5',
    category: 'international_org',
    country: 'International',
    language: 'en',
    publisher: 'World Bank Group',
    sourceType: 'api',
    reliabilityScore: 96,
    reliabilityTier: 'official',
    integrationMethod: 'Public REST JSON API (CC-BY 4.0)',
    accessNotes: 'Open data API; refreshes GDP growth, nominal GDP, population, and exports % GDP.',
    collectionFrequencyMinutes: 360,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'International Monetary Fund (IMF) — DataMapper Ethiopia',
    domain: 'www.imf.org',
    feedUrl: 'https://www.imf.org/external/datamapper/api/v1/NGDP_RPCH/ETH',
    category: 'international_org',
    country: 'International',
    language: 'en',
    publisher: 'International Monetary Fund',
    sourceType: 'api',
    reliabilityScore: 96,
    reliabilityTier: 'official',
    integrationMethod: 'Public IMF DataMapper JSON API',
    accessNotes: 'Authoritative IMF World Economic Outlook GDP & CPI projections for Ethiopia.',
    collectionFrequencyMinutes: 360,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'National Bank of Ethiopia (NBE)',
    domain: 'nbe.gov.et',
    feedUrl: 'https://nbe.gov.et/feed/',
    category: 'official_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'National Bank of Ethiopia',
    sourceType: 'rss',
    reliabilityScore: 95,
    reliabilityTier: 'official',
    integrationMethod: 'Official WordPress RSS feed',
    accessNotes: 'Canonical source for Birr exchange directives, FX updates, and monetary policy.',
    collectionFrequencyMinutes: 60,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'FDRE Office of the Prime Minister — News & Statements',
    domain: 'pmo.gov.et',
    feedUrl: 'https://pmo.gov.et/news/',
    category: 'official_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'FDRE Office of the Prime Minister',
    sourceType: 'web_public',
    reliabilityScore: 96,
    reliabilityTier: 'official',
    integrationMethod: 'Public official News listing covering Editorial, Press Release, Statements, Articles, Speeches and Cabinet Decisions',
    accessNotes: 'Primary source for what the Prime Minister’s Office announces or publishes. Treat statements as attributed official positions; independently corroborate factual outcome claims.',
    collectionFrequencyMinutes: 60,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'Ethiopian Government Communication Service',
    domain: 'www.gcs.gov.et',
    feedUrl: 'https://www.gcs.gov.et/en/news/',
    category: 'official_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'Government Communication Service',
    sourceType: 'web_public',
    reliabilityScore: 92,
    reliabilityTier: 'official',
    integrationMethod: 'Public official news, press releases and government statements',
    accessNotes: 'Official government communications source. Preserve attribution and seek independent corroboration for contested or outcome claims.',
    collectionFrequencyMinutes: 60,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'Ethiopian News Agency (ENA)',
    domain: 'www.ena.et',
    feedUrl: 'https://www.ena.et/web/eng',
    category: 'official_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'Ethiopian News Agency',
    sourceType: 'web_public',
    reliabilityScore: 86,
    reliabilityTier: 'official',
    integrationMethod: 'Permitted public HTML headline & link extraction',
    accessNotes: 'Official Ethiopian news agency; corroborate policy/project claims externally.',
    collectionFrequencyMinutes: 60,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'Ethiopian Investment Commission (EIC)',
    domain: 'investethiopia.gov.et',
    feedUrl: 'https://www.investethiopia.gov.et/feed/',
    category: 'official_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'Ethiopian Investment Commission',
    sourceType: 'rss',
    reliabilityScore: 93,
    reliabilityTier: 'official',
    integrationMethod: 'Official RSS / Public investment portal',
    accessNotes: 'Subject to regional network reachability from cloud hosts.',
    collectionFrequencyMinutes: 360,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'Ethiopian Statistical Service (ESS)',
    domain: 'ess.gov.et',
    feedUrl: 'https://ess.gov.et/',
    category: 'official_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'Ethiopian Statistical Service',
    sourceType: 'institutional_report',
    reliabilityScore: 92,
    reliabilityTier: 'official',
    integrationMethod: 'Public statistical bulletins (CPI, labor, agriculture)',
    accessNotes: 'Subject to domestic portal availability; no structured public API exposed.',
    collectionFrequencyMinutes: 1440,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'Ministry of Finance Ethiopia',
    domain: 'www.mofed.gov.et',
    feedUrl: 'https://www.mofed.gov.et/',
    category: 'official_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'Ministry of Finance',
    sourceType: 'institutional_report',
    reliabilityScore: 94,
    reliabilityTier: 'official',
    integrationMethod: 'Public fiscal bulletins & budget documents',
    accessNotes: 'Official federal fiscal portal; subject to regional TLS/reachability.',
    collectionFrequencyMinutes: 1440,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'Addis Fortune',
    domain: 'addisfortune.news',
    feedUrl: 'https://addisfortune.news/feed/',
    category: 'independent_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'Independent News & Media PLC',
    sourceType: 'rss',
    reliabilityScore: 86,
    reliabilityTier: 'high',
    integrationMethod: 'Public RSS feed (metadata & permitted excerpt only)',
    accessNotes: 'Independent Ethiopian business, finance, and policy weekly.',
    collectionFrequencyMinutes: 60,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'Capital Ethiopia',
    domain: 'www.capitalethiopia.com',
    feedUrl: 'https://www.capitalethiopia.com/feed/',
    category: 'independent_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'Crown Publishing',
    sourceType: 'rss',
    reliabilityScore: 85,
    reliabilityTier: 'high',
    integrationMethod: 'Public RSS feed (metadata & permitted excerpt only)',
    accessNotes: 'Independent Ethiopian business and economic newspaper.',
    collectionFrequencyMinutes: 60,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'Ethiopian Monitor',
    domain: 'ethiopianmonitor.com',
    feedUrl: 'https://ethiopianmonitor.com/feed/',
    category: 'independent_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'Ethiopian Monitor',
    sourceType: 'rss',
    reliabilityScore: 81,
    reliabilityTier: 'high',
    integrationMethod: 'Public RSS feed (metadata & permitted excerpt only)',
    accessNotes: 'Ethiopian national, business, and development news feed.',
    collectionFrequencyMinutes: 60,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'AllAfrica — Ethiopia Headlines',
    domain: 'allafrica.com',
    feedUrl: 'https://allafrica.com/tools/headlines/rdf/ethiopia/headlines.rdf',
    category: 'independent_ethiopian',
    country: 'Pan-African',
    language: 'en',
    publisher: 'AllAfrica Global Media',
    sourceType: 'rss',
    reliabilityScore: 83,
    reliabilityTier: 'high',
    integrationMethod: 'Public RSS/RDF Ethiopia news syndication feed',
    accessNotes: 'Aggregates Ethiopian and regional reporting with original attribution.',
    collectionFrequencyMinutes: 60,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'Addis Standard',
    domain: 'addisstandard.com',
    feedUrl: 'https://addisstandard.com/feed/',
    category: 'independent_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'JAKENN Publishing PLC',
    sourceType: 'rss',
    reliabilityScore: 84,
    reliabilityTier: 'high',
    integrationMethod: 'RSS feed currently gated by Cloudflare bot challenge (403)',
    accessNotes: 'Requires publisher allowlisting or official API permission for automated sync.',
    collectionFrequencyMinutes: 360,
    isActive: true,
    requiresAuth: true,
  },
  {
    name: 'The Reporter Ethiopia',
    domain: 'www.thereporterethiopia.com',
    feedUrl: 'https://www.thereporterethiopia.com/feed/',
    category: 'independent_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'Media & Communications Center',
    sourceType: 'rss',
    reliabilityScore: 85,
    reliabilityTier: 'high',
    integrationMethod: 'RSS feed currently returns HTTP 403 to automated clients',
    accessNotes: 'Requires publisher permission/allowlist for automated server collection.',
    collectionFrequencyMinutes: 360,
    isActive: true,
    requiresAuth: true,
  },
  {
    name: 'BBC News — Africa',
    domain: 'feeds.bbci.co.uk',
    feedUrl: 'https://feeds.bbci.co.uk/news/world/africa/rss.xml',
    category: 'international_media',
    country: 'United Kingdom',
    language: 'en',
    publisher: 'BBC News',
    sourceType: 'rss',
    reliabilityScore: 91,
    reliabilityTier: 'high',
    integrationMethod: 'Public RSS feed filtered for Ethiopia entities',
    accessNotes: 'Store headlines, timestamps, URLs, and short excerpts only.',
    collectionFrequencyMinutes: 30,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'Deutsche Welle — Africa',
    domain: 'rss.dw.com',
    feedUrl: 'https://rss.dw.com/xml/rss-en-africa',
    category: 'international_media',
    country: 'Germany',
    language: 'en',
    publisher: 'Deutsche Welle',
    sourceType: 'rss',
    reliabilityScore: 90,
    reliabilityTier: 'high',
    integrationMethod: 'Public RSS feed filtered for Ethiopia entities',
    accessNotes: 'Store headlines, timestamps, URLs, and short excerpts only.',
    collectionFrequencyMinutes: 60,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'Al Jazeera — World & Horn of Africa',
    domain: 'www.aljazeera.com',
    feedUrl: 'https://www.aljazeera.com/xml/rss/all.xml',
    category: 'international_media',
    country: 'International',
    language: 'en',
    publisher: 'Al Jazeera Media Network',
    sourceType: 'rss',
    reliabilityScore: 86,
    reliabilityTier: 'high',
    integrationMethod: 'Public RSS feed filtered for Ethiopia entities',
    accessNotes: 'Store headlines, timestamps, URLs, and short excerpts only.',
    collectionFrequencyMinutes: 60,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'United Nations News — Africa',
    domain: 'news.un.org',
    feedUrl: 'https://news.un.org/feed/subscribe/en/news/region/africa/feed/rss.xml',
    category: 'international_org',
    country: 'International',
    language: 'en',
    publisher: 'United Nations Department of Global Communications',
    sourceType: 'rss',
    reliabilityScore: 95,
    reliabilityTier: 'official',
    integrationMethod: 'Public UN Africa RSS feed filtered for Ethiopia',
    accessNotes: 'Official UN reporting covering development, humanitarian, and peace briefings.',
    collectionFrequencyMinutes: 120,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'World Health Organization (WHO) — News',
    domain: 'www.who.int',
    feedUrl: 'https://www.who.int/rss-feeds/news-english.xml',
    category: 'international_org',
    country: 'International',
    language: 'en',
    publisher: 'World Health Organization',
    sourceType: 'rss',
    reliabilityScore: 96,
    reliabilityTier: 'official',
    integrationMethod: 'Public WHO RSS feed filtered for Ethiopia',
    accessNotes: 'Official global public health alerts and Ethiopia health updates.',
    collectionFrequencyMinutes: 360,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'UNDP Ethiopia',
    domain: 'www.undp.org',
    feedUrl: 'https://www.undp.org/ethiopia',
    category: 'international_org',
    country: 'International',
    language: 'en',
    publisher: 'United Nations Development Programme',
    sourceType: 'web_public',
    reliabilityScore: 94,
    reliabilityTier: 'official',
    integrationMethod: 'Permitted public HTML newsroom extraction',
    accessNotes: 'UNDP Ethiopia development program announcements and reports.',
    collectionFrequencyMinutes: 360,
    isActive: true,
    requiresAuth: false,
  },
  {
    name: 'ReliefWeb (UN OCHA) — Ethiopia',
    domain: 'reliefweb.int',
    feedUrl: 'https://reliefweb.int/country/eth/rss.xml',
    category: 'international_org',
    country: 'International',
    language: 'en',
    publisher: 'United Nations OCHA',
    sourceType: 'rss',
    reliabilityScore: 94,
    reliabilityTier: 'official',
    integrationMethod: 'Requires ReliefWeb v2 API approved appname credential',
    accessNotes: 'Legacy v1 API decommissioned (410); RSS returns 406 bot challenge without API registration.',
    collectionFrequencyMinutes: 360,
    isActive: true,
    requiresAuth: true,
  },
  {
    name: 'UNESCO World Heritage — Ethiopia',
    domain: 'whc.unesco.org',
    feedUrl: 'https://whc.unesco.org/en/statesparties/et',
    category: 'international_org',
    country: 'International',
    language: 'en',
    publisher: 'UNESCO',
    sourceType: 'institutional_report',
    reliabilityScore: 97,
    reliabilityTier: 'official',
    integrationMethod: 'Reference portal currently gated by Cloudflare (403)',
    accessNotes: 'Authoritative cultural and natural heritage register; requires manual verification or open API.',
    collectionFrequencyMinutes: 1440,
    isActive: true,
    requiresAuth: true,
  },
  {
    name: 'Crossref Academic Research — Ethiopia',
    domain: 'api.crossref.org',
    feedUrl: 'https://api.crossref.org/works?query=ethiopia&rows=8&sort=published&order=desc',
    category: 'research_industry',
    country: 'International',
    language: 'en',
    publisher: 'Crossref Metadata API',
    sourceType: 'api',
    reliabilityScore: 92,
    reliabilityTier: 'high',
    integrationMethod: 'Public scholarly DOI metadata REST API',
    accessNotes: 'Indexes peer-reviewed Ethiopian university and international journal articles.',
    collectionFrequencyMinutes: 360,
    isActive: true,
    requiresAuth: false,
  },
];

async function upsertSourceRegistry(): Promise<Map<string, number>> {
  const map = new Map<string, number>();

  for (const src of REGISTERED_SOURCES) {
    const existing = await db
      .select({ id: sources.id })
      .from(sources)
      .where(eq(sources.domain, src.domain))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(sources)
        .set({
          name: src.name,
          feedUrl: src.feedUrl,
          category: src.category,
          sourceType: src.sourceType,
          integrationMethod: src.integrationMethod,
          accessNotes: src.accessNotes,
          requiresAuth: src.requiresAuth,
        })
        .where(eq(sources.id, existing[0].id));
      map.set(src.domain, existing[0].id);
    } else {
      const [inserted] = await db.insert(sources).values(src).returning({ id: sources.id });
      map.set(src.domain, inserted.id);
    }
  }

  return map;
}

/**
 * Apply narrowly scoped, idempotent corrections to legacy seed rows.
 * Live API values are deliberately excluded: only seed_reference rows are changed.
 */
async function ensureEvidenceQualityBaseline(): Promise<void> {
  const reviewedOn = '2026-11-29';
  const withheldIndicatorCodes = [
    'WB_GDP_GROWTH',
    'WB_GDP_CURRENT_USD',
    'WB_POPULATION',
  ];

  await db
    .update(economicIndicators)
    .set({
      value: 'Not available — awaiting live World Bank API sync',
      reportingPeriod: 'No validated reference year — pending live sync',
      updatedDate: reviewedOn,
      verificationStatus: 'PENDING',
      notes: 'Legacy seed value withheld because its reference year is not validated. Populate only from the corresponding World Bank API indicator. Last checked is KAKU’s review date, not a statistical release date.',
    })
    .where(
      and(
        inArray(economicIndicators.code, withheldIndicatorCodes),
        eq(economicIndicators.dataOrigin, 'seed_reference')
      )
    );

  const pendingSeedSlugs = [
    'ethiopia-major-exports-commodities-profile',
    'ethiopia-foreign-investment-establishment-guide',
    'ethiopia-unesco-heritage-tourism-destinations',
    'ethiopia-history-geography-languages-overview',
    'ethiopia-higher-education-tvet-universities-overview',
    'ethiopia-public-health-infrastructure-overview',
    'living-working-in-addis-ababa-practical-guide',
    'telecom-liberalization-digital-finance-ethiopia',
  ];

  await db
    .update(knowledgeRecords)
    .set({ verificationStatus: 'PENDING' })
    .where(
      and(
        inArray(knowledgeRecords.slug, pendingSeedSlugs),
        eq(knowledgeRecords.dataOrigin, 'seed_reference')
      )
    );

  await db
    .update(economicIndicators)
    .set({ verificationStatus: 'PENDING', updatedDate: reviewedOn })
    .where(
      and(
        inArray(economicIndicators.code, ['NBE_FX_REGIME', 'IMF_PROGRAM_ECF']),
        eq(economicIndicators.dataOrigin, 'seed_reference')
      )
    );

  // A future publication date is not a valid past publication record. Quarantine
  // these legacy live-collected rows while preserving the original source URL.
  await db
    .update(knowledgeRecords)
    .set({
      publishedAt: 'Not provided',
      eventDate: null,
      verificationStatus: 'PENDING',
      metadata: sql`COALESCE(metadata, '{}'::jsonb) || jsonb_build_object(
        'publicationDateStatus', 'future_date_quarantined',
        'claimVerification', 'not_independently_verified'
      )`,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(knowledgeRecords.dataOrigin, 'live_collected'),
        sql`published_at ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}

export async function ensureInitialSeed(): Promise<void> {
  if (seededOnce) return;

  const sourceByDomain = await upsertSourceRegistry();
  await ensureEvidenceQualityBaseline();

  // Ensure existing initial seed rows are explicitly flagged as seed_reference (honest provenance)
  const [{ value: existingRecords }] = await db.select({ value: count() }).from(knowledgeRecords);

  if (existingRecords > 0) {
    await ensureCanonicalKnowledgeGraph();
    await ensureCorroboratedClaimsBaseline();
    await ensurePhase3BDomainData();
    await ensurePhase3DData();
    seededOnce = true;
    return;
  }

  await db.insert(economicIndicators).values([
    {
      code: 'WB_GDP_GROWTH',
      label: 'Real GDP Growth (Annual %)',
      value: 'Not available — awaiting live World Bank API sync',
      unit: 'Annual % change',
      reportingPeriod: 'No validated reference year — pending live sync',
      sourceName: 'World Bank Open Data',
      sourceUrl: 'https://data.worldbank.org/country/ethiopia',
      updatedDate: '2026-11-29',
      verificationStatus: 'PENDING',
      dataOrigin: 'seed_reference',
      category: 'macro',
      notes: 'Legacy seed value withheld because its reference year is not validated. Populate only from World Bank API indicator NY.GDP.MKTP.KD.ZG; updatedDate records this seed review, not a statistical release date.',
    },
    {
      code: 'WB_GDP_CURRENT_USD',
      label: 'Gross Domestic Product (Current USD)',
      value: 'Not available — awaiting live World Bank API sync',
      unit: 'USD Billions',
      reportingPeriod: 'No validated reference year — pending live sync',
      sourceName: 'World Bank Open Data',
      sourceUrl: 'https://data.worldbank.org/indicator/NY.GDP.MKTP.CD?locations=ET',
      updatedDate: '2026-11-29',
      verificationStatus: 'PENDING',
      dataOrigin: 'seed_reference',
      category: 'macro',
      notes: 'Legacy seed value withheld because its reference year is not validated. Populate only from World Bank API indicator NY.GDP.MKTP.CD; updatedDate records this seed review, not a statistical release date.',
    },
    {
      code: 'WB_POPULATION',
      label: 'Population',
      value: 'Not available — awaiting live World Bank API sync',
      unit: 'Millions of residents',
      reportingPeriod: 'No validated reference year — pending live sync',
      sourceName: 'World Bank / UN Population Division',
      sourceUrl: 'https://data.worldbank.org/indicator/SP.POP.TOTL?locations=ET',
      updatedDate: '2026-11-29',
      verificationStatus: 'PENDING',
      dataOrigin: 'seed_reference',
      category: 'macro',
      notes: 'Legacy seed value withheld because its reference year is not validated. Populate only from World Bank API indicator SP.POP.TOTL; updatedDate records this seed review, not a statistical release date.',
    },
    {
      code: 'NBE_FX_REGIME',
      label: 'Exchange Rate Regime',
      value: 'Market-Determined Float',
      unit: 'Policy Directive',
      reportingPeriod: 'Effective July 29, 2024 – Present',
      sourceName: 'National Bank of Ethiopia',
      sourceUrl: 'https://nbe.gov.et/',
      updatedDate: '2026-11-29',
      verificationStatus: 'PENDING',
      dataOrigin: 'seed_reference',
      category: 'monetary',
      notes: 'NBE transitioned the Ethiopian Birr (ETB) to a market-clearing exchange rate framework.',
    },
    {
      code: 'IMF_PROGRAM_ECF',
      label: 'IMF Extended Credit Facility (ECF)',
      value: '$3.4B',
      unit: '4-Year Arrangement',
      reportingPeriod: 'Approved July 2024',
      sourceName: 'International Monetary Fund',
      sourceUrl: 'https://www.imf.org/en/Countries/ETH',
      updatedDate: '2026-11-29',
      verificationStatus: 'PENDING',
      dataOrigin: 'seed_reference',
      category: 'investment',
      notes: 'Supports macroeconomic stabilization, FX reform, and external debt restructuring.',
    },
    {
      code: 'ESS_INFLATION_NOTE',
      label: 'Official National CPI Inflation (ESS)',
      value: 'Awaiting Direct ESS Feed',
      unit: 'Monthly YoY %',
      reportingPeriod: 'Pending Direct Portal Sync',
      sourceName: 'Ethiopian Statistical Service (ESS)',
      sourceUrl: 'https://ess.gov.et/',
      updatedDate: '2025-02-15',
      verificationStatus: 'PENDING',
      dataOrigin: 'seed_reference',
      category: 'monetary',
      notes: 'Ethiopian Statistical Service portal (ess.gov.et) currently exposes no public API and times out from cloud hosts; IMF CPI forecasts are tracked separately under IMF_CPI_INFLATION.',
    },
  ]);

  const knowledgeSeed = [
    {
      slug: 'ethiopia-major-exports-commodities-profile',
      title: 'Ethiopia Major Exports & Agricultural Commodity Profile',
      summary:
        'Coffee remains Ethiopia’s largest merchandise export earner, followed by oilseeds (sesame), cut flowers, gold, pulses, khat, textiles, and electricity exports to neighboring East African grids.',
      content:
        'Ethiopia’s merchandise export structure is anchored by agricultural commodities alongside light manufacturing and regional power exports. Arabica coffee—grown primarily in Oromia, Sidama, and South West Ethiopia—accounts for the largest share of goods export revenue. Oilseeds (notably sesame), pulses, and horticultural exports (cut flowers from Ziway, Bishoftu, and Holleta corridors) form key non-coffee pillars. In services, Ethiopian Airlines international passenger and cargo operations generate substantial foreign exchange.',
      domain: 'business',
      recordType: 'briefing',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'National',
      sourceId: sourceByDomain.get('api.worldbank.org') ?? null,
      sourceName: 'World Bank & National Bank of Ethiopia (Reference Baseline)',
      sourceUrl: 'https://data.worldbank.org/country/ethiopia',
      publishedAt: '2025-03-10',
      reportingPeriod: 'Curated Reference Baseline',
      entities: {
        organizations: ['National Bank of Ethiopia', 'Ethiopian Airlines'],
        locations: ['Oromia', 'Sidama', 'Ziway', 'Bishoftu'],
        projects: [],
        topics: ['Exports', 'Coffee', 'Horticulture', 'Oilseeds'],
      },
      evidence: [
        {
          claim: 'Coffee, oilseeds, and cut flowers lead Ethiopia’s merchandise export basket.',
          stance: 'supports',
          sourcePublisher: 'World Bank Ethiopia Overview',
          sourceUrl: 'https://www.worldbank.org/en/country/ethiopia/overview',
          excerpt: 'Agriculture employs the majority of Ethiopia’s workforce and leads goods exports.',
          publishedDate: '2025-03-10',
          confidenceStatus: 'PUBLISHED',
        },
      ],
    },
    {
      slug: 'ethiopia-foreign-investment-establishment-guide',
      title: 'Establishing a Foreign Investment Enterprise in Ethiopia (EIC Framework)',
      summary:
        'Foreign investors register through the Ethiopian Investment Commission (EIC) under Investment Proclamation No. 1180/2020 and Regulation No. 474/2020 using a negative-list market access framework.',
      content:
        'Under Ethiopia’s Investment Proclamation No. 1180/2020 and Regulation No. 474/2020, standard foreign enterprise establishment requires verifying sector eligibility, meeting statutory minimum capital thresholds ($200,000 wholly foreign-owned or $150,000 joint venture under standard provisions), securing commercial registration and an investment permit via EIC, obtaining a TIN, and registering foreign capital inflows with the National Bank of Ethiopia. Verify latest directives directly with EIC before committing capital.',
      domain: 'investment',
      recordType: 'guide',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'National',
      sourceId: sourceByDomain.get('investethiopia.gov.et') ?? null,
      sourceName: 'Ethiopian Investment Commission (Reference Baseline)',
      sourceUrl: 'https://www.investethiopia.gov.et/',
      publishedAt: '2025-02-01',
      reportingPeriod: 'Proclamation 1180/2020 Reference',
      entities: {
        organizations: ['Ethiopian Investment Commission', 'National Bank of Ethiopia'],
        locations: ['Addis Ababa'],
        projects: ['EIC One-Stop Service'],
        topics: ['FDI', 'Business Registration', 'Proclamation 1180/2020'],
      },
      evidence: [],
    },
    {
      slug: 'ethiopia-economic-reform-fx-liberalization-2024',
      title: 'Macroeconomic Reform, Birr Float & IMF ECF Program Analysis',
      summary:
        'In July 2024 Ethiopia adopted a market-determined exchange rate and secured a $3.4B IMF Extended Credit Facility, generating debate over transitional inflation versus improved FX liquidity.',
      content:
        'On July 29, 2024, the National Bank of Ethiopia transitioned the Ethiopian Birr (ETB) to a market-determined exchange rate regime, paired with an IMF Extended Credit Facility ($3.4B). Official institutions emphasize improved formal FX liquidity and reduced parallel-market premiums, whereas domestic manufacturers and household surveys report transitional import cost and inflationary pressures.',
      domain: 'economy',
      recordType: 'analysis',
      verificationStatus: 'DISPUTED',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'National',
      sourceId: sourceByDomain.get('nbe.gov.et') ?? null,
      sourceName: 'National Bank of Ethiopia / IMF / Domestic Media (Reference)',
      sourceUrl: 'https://nbe.gov.et/',
      publishedAt: '2025-01-20',
      reportingPeriod: '2024–2025 Reform Cycle',
      entities: {
        organizations: ['National Bank of Ethiopia', 'International Monetary Fund'],
        locations: ['Addis Ababa'],
        projects: ['Homegrown Economic Reform Agenda 2.0'],
        topics: ['Exchange Rate', 'IMF ECF', 'Inflation'],
      },
      evidence: [
        {
          claim: 'NBE introduced market-clearing FX pricing on July 29, 2024.',
          stance: 'supports',
          sourcePublisher: 'National Bank of Ethiopia',
          sourceUrl: 'https://nbe.gov.et/',
          excerpt: 'Foreign exchange directive reform moves Ethiopia to a market-based exchange rate system.',
          publishedDate: '2024-07-29',
          confidenceStatus: 'PUBLISHED',
        },
        {
          claim: 'Short-term price pass-through and import cost adjustments remain contested across domestic industry surveys.',
          stance: 'disputes',
          sourcePublisher: 'The Reporter Ethiopia',
          sourceUrl: 'https://www.thereporterethiopia.com/',
          excerpt: 'Manufacturers report varying impacts from higher imported raw-material costs alongside improved formal FX access.',
          publishedDate: '2025-01-12',
          confidenceStatus: 'PUBLISHED',
        },
      ],
    },
    {
      slug: 'ethiopia-unesco-heritage-tourism-destinations',
      title: 'Ethiopia Cultural & Natural Heritage Destinations (UNESCO & National Parks)',
      summary:
        'Ethiopia hosts major UNESCO World Heritage Sites including Lalibela, Axum, Gondar, Simien Mountains, Bale Mountains, Harar Jugol, Konso, and Gedeo Cultural Landscape.',
      content:
        'Ethiopia’s tourism portfolio spans ancient architectural civilizations, highland ecosystems, and living cultural landscapes. In the north sit Lalibela, Axum, Gondar, and Simien Mountains National Park; in 2023 UNESCO inscribed Bale Mountains National Park and the Gedeo Cultural Landscape. Always verify regional travel advisories before booking domestic circuits.',
      domain: 'tourism',
      recordType: 'guide',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'Multi-Regional',
      sourceId: sourceByDomain.get('whc.unesco.org') ?? null,
      sourceName: 'UNESCO World Heritage Centre (Reference Baseline)',
      sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
      publishedAt: '2025-01-05',
      reportingPeriod: 'Reference Register',
      entities: {
        organizations: ['UNESCO'],
        locations: ['Lalibela', 'Axum', 'Gondar', 'Simien Mountains', 'Bale Mountains', 'Harar'],
        projects: [],
        topics: ['UNESCO Heritage', 'Tourism', 'National Parks'],
      },
      evidence: [],
    },
    {
      slug: 'ethiopia-history-geography-languages-overview',
      title: 'Ethiopia Discovery: Geography, Federal Regions, History & Languages',
      summary:
        'A Horn of Africa nation of 12 regional states and 2 chartered cities, spanning Afro-alpine highlands above 4,500m to the Danakil Depression, with over 80 spoken languages.',
      content:
        'Ethiopia borders Eritrea, Djibouti, Somalia, Kenya, South Sudan, and Sudan across ~1.1 million sq km. Administratively it comprises 12 regional states and 2 chartered cities (Addis Ababa and Dire Dawa). Major languages include Afaan Oromoo, Amharic, Tigrigna, Af-Somali, Sidamu Afoo, and Wolayttatto, alongside English in higher education and commerce.',
      domain: 'discovery',
      recordType: 'briefing',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'National',
      sourceId: sourceByDomain.get('ess.gov.et') ?? null,
      sourceName: 'Ethiopian Statistical Service (Reference Baseline)',
      sourceUrl: 'https://ess.gov.et/',
      publishedAt: '2025-01-15',
      reportingPeriod: 'Constitutional & Geographic Reference',
      entities: {
        organizations: ['African Union', 'Ethiopian Statistical Service'],
        locations: ['Addis Ababa', 'Dire Dawa', 'Oromia', 'Amhara', 'Tigray', 'Sidama'],
        projects: [],
        topics: ['Geography', 'History', 'Federal Regions', 'Languages'],
      },
      evidence: [],
    },
    {
      slug: 'ethiopia-higher-education-tvet-universities-overview',
      title: 'Higher Education, Public Universities & TVET System in Ethiopia',
      summary:
        'Ethiopia operates over 45 public universities alongside private colleges and a national Technical and Vocational Education and Training (TVET) framework.',
      content:
        'Coordinated by the Ministry of Education and Education and Training Authority (ETA), public universities include Addis Ababa, Jimma, Hawassa, Bahir Dar, Mekelle, Haramaya, and Adama Science and Technology University. Verify active scholarship deadlines directly with host institutions.',
      domain: 'education',
      recordType: 'briefing',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'National',
      sourceId: null,
      sourceName: 'Ministry of Education Ethiopia (Reference Baseline)',
      sourceUrl: 'https://www.aau.edu.et/',
      publishedAt: '2025-01-10',
      reportingPeriod: 'Academic Structure Reference',
      entities: {
        organizations: ['Addis Ababa University', 'Ministry of Education Ethiopia'],
        locations: ['Addis Ababa', 'Jimma', 'Hawassa', 'Bahir Dar'],
        projects: [],
        topics: ['Universities', 'TVET', 'Scholarships'],
      },
      evidence: [],
    },
    {
      slug: 'ethiopia-public-health-infrastructure-overview',
      title: 'Public Health System & Healthcare Infrastructure in Ethiopia',
      summary:
        'Ethiopia structures healthcare around primary health posts/centers, general hospitals, and specialized referral hospitals supported by the Health Extension Program and EPHI.',
      content:
        'Public healthcare delivery operates across primary, secondary, and tertiary tiers, supported by the Ethiopian Public Health Institute (EPHI) and international health partners including WHO. Content in KAKU Ethiopia is educational institutional intelligence only—never medical diagnosis or treatment.',
      domain: 'health',
      recordType: 'briefing',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'National',
      sourceId: sourceByDomain.get('www.who.int') ?? null,
      sourceName: 'WHO / EPHI (Reference Baseline)',
      sourceUrl: 'https://www.who.int/countries/eth',
      publishedAt: '2025-01-18',
      reportingPeriod: 'Public Health Overview',
      entities: {
        organizations: ['WHO Ethiopia', 'Ethiopian Public Health Institute'],
        locations: ['Addis Ababa'],
        projects: ['Health Extension Program'],
        topics: ['Public Health', 'Healthcare Infrastructure'],
      },
      evidence: [],
    },
    {
      slug: 'living-working-in-addis-ababa-practical-guide',
      title: 'Living & Working in Ethiopia: Addis Ababa Relocation & Practical Guide',
      summary:
        'Practical guidance for expatriates, researchers, and returning diaspora on residency/work permits, housing districts, Addis Ababa transport, and digital payments.',
      content:
        'Addis Ababa hosts the African Union and UNECA. International professionals require employment or investor residence permits via ICS and MoLS/EIC. Digital payments (Telebirr, CBE Birr, M-Pesa Ethiopia) are widely used across urban services.',
      domain: 'living',
      recordType: 'guide',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'Addis Ababa',
      sourceId: sourceByDomain.get('investethiopia.gov.et') ?? null,
      sourceName: 'EIC & ICS (Reference Baseline)',
      sourceUrl: 'https://www.investethiopia.gov.et/',
      publishedAt: '2025-02-05',
      reportingPeriod: 'Relocation Reference',
      entities: {
        organizations: ['Immigration and Citizenship Service', 'Ethio Telecom', 'Safaricom Ethiopia'],
        locations: ['Addis Ababa'],
        projects: [],
        topics: ['Work Permits', 'Housing', 'Mobile Money'],
      },
      evidence: [],
    },
    {
      slug: 'telecom-liberalization-digital-finance-ethiopia',
      title: 'Telecommunications Liberalization & Digital Financial Services Expansion',
      summary:
        'Ethiopia’s telecom and mobile money sector expanded following Safaricom Ethiopia’s entry, M-Pesa licensing, and Ethio Telecom’s Telebirr scale-up.',
      content:
        'Alongside state-owned Ethio Telecom (4G/5G and Telebirr), Safaricom Ethiopia operates commercial mobile services and M-Pesa financial services under Ethiopian Communications Authority and NBE licensing.',
      domain: 'news',
      recordType: 'analysis',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'National',
      sourceId: sourceByDomain.get('www.thereporterethiopia.com') ?? null,
      sourceName: 'ECA / Sector Reference Baseline',
      sourceUrl: 'https://www.thereporterethiopia.com/',
      publishedAt: '2025-02-22',
      reportingPeriod: 'Sector Reference',
      entities: {
        organizations: ['Ethiopian Communications Authority', 'Ethio Telecom', 'Safaricom Ethiopia'],
        locations: ['Addis Ababa', 'Dire Dawa', 'Hawassa'],
        projects: ['5G & Mobile Money Expansion'],
        topics: ['Telecommunications', 'Fintech'],
      },
      evidence: [],
    },
  ];

  for (const item of knowledgeSeed) {
    const [inserted] = await db
      .insert(knowledgeRecords)
      .values({
        slug: item.slug,
        title: item.title,
        summary: item.summary,
        content: item.content,
        domain: item.domain,
        recordType: item.recordType,
        verificationStatus: item.verificationStatus,
        reviewStatus: item.reviewStatus,
        dataOrigin: item.dataOrigin,
        isSeedData: item.isSeedData,
        language: item.language,
        region: item.region,
        sourceId: item.sourceId,
        sourceName: item.sourceName,
        sourceUrl: item.sourceUrl,
        contentHash: sha256(`${item.title}|${item.sourceUrl}`),
        publishedAt: item.publishedAt,
        reportingPeriod: item.reportingPeriod,
        entities: item.entities,
      })
      .returning();

    if (item.evidence.length > 0 && inserted) {
      await db.insert(claimEvidence).values(
        item.evidence.map((ev) => ({
          knowledgeRecordId: inserted.id,
          claim: ev.claim,
          stance: ev.stance,
          sourcePublisher: ev.sourcePublisher,
          sourceUrl: ev.sourceUrl,
          excerpt: ev.excerpt,
          publishedDate: ev.publishedDate,
          confidenceStatus: ev.confidenceStatus,
        }))
      );
    }
  }

  await db.insert(nationalProjects).values([
    {
      slug: 'grand-ethiopian-renaissance-dam-gerd',
      name: 'Grand Ethiopian Renaissance Dam (GERD)',
      description:
        'Hydroelectric power project on the Blue Nile (Abay) River designed for over 5,150 MW capacity. Multiple turbines generate power while civil/electromechanical finalization remains tracked.',
      sector: 'dam',
      region: 'Benishangul-Gumuz',
      locationName: 'Guba, Benishangul-Gumuz Region',
      latitude: 11.2156,
      longitude: 35.0928,
      responsibleOrg: 'Ethiopian Electric Power (EEP)',
      announcedDate: '2011-04-02',
      estimatedInvestment: 'Approx. $4.8B – $5.0B (domestically financed)',
      fundingInfo: 'Financed domestically through public bonds, treasury allocations, and citizen contributions.',
      status: 'Under construction',
      completionSummary:
        'Several generating units actively feed the national grid; full multi-turbine commissioning and downstream diplomatic agreements remain ongoing.',
      expectedBenefits:
        'National baseload electricity expansion, industrial power supply, and regional grid exports.',
      verificationStatus: 'CORROBORATED',
      dataOrigin: 'seed_reference',
      disputeNotes:
        'Downstream riparian negotiations with Egypt and Sudan regarding drought-mitigation and operating rules remain disputed and actively reported.',
      milestones: [
        { date: '2011-04-02', title: 'Foundation stone laid at Guba', status: 'Completed' },
        { date: '2022-02-20', title: 'First turbine electricity generation initiated', status: 'Completed' },
        { date: '2024-08-25', title: 'Additional generating turbines synchronized to grid', status: 'Completed' },
        { date: '2025-12-31', title: 'Remaining upper-unit electromechanical commissioning', status: 'Under construction' },
      ],
      supportingSources: [
        { name: 'Ethiopian News Agency', url: 'https://www.ena.et/web/eng', publishedDate: '2024-08-25' },
        { name: 'BBC News Africa', url: 'https://www.bbc.com/news/world-africa', publishedDate: '2024-09-01' },
      ],
      lastVerifiedAt: '2025-03-01',
    },
    {
      slug: 'addis-ababa-djibouti-standard-gauge-railway',
      name: 'Addis Ababa–Djibouti Standard Gauge Railway',
      description:
        '752 km electrified standard-gauge freight and passenger railway connecting Addis Ababa (Sebeta) through Adama and Dire Dawa to the Port of Djibouti.',
      sector: 'railway',
      region: 'Oromia / Dire Dawa / Somali',
      locationName: 'Sebeta–Adama–Dire Dawa–Djibouti Corridor',
      latitude: 8.9806,
      longitude: 38.7578,
      responsibleOrg: 'Ethio-Djibouti Railway (EDR)',
      announcedDate: '2011-09-01',
      estimatedInvestment: 'Approx. $4.0B (Ethiopia & Djibouti segments)',
      fundingInfo: 'Ethiopian sovereign allocations and China Exim Bank credit facilities.',
      status: 'Operational',
      completionSummary:
        'Commercial freight and passenger operations active; ongoing focus on dry-port spur lines and logistics throughput.',
      expectedBenefits:
        'Reduces freight transit time between Addis Ababa and Red Sea maritime access.',
      verificationStatus: 'CORROBORATED',
      dataOrigin: 'seed_reference',
      disputeNotes: null,
      milestones: [
        { date: '2018-01-01', title: 'Full commercial freight & passenger operations launched', status: 'Completed' },
        { date: '2024-01-15', title: 'Transition to local Ethio-Djibouti joint management', status: 'Completed' },
      ],
      supportingSources: [
        { name: 'Ethiopian News Agency', url: 'https://www.ena.et/web/eng', publishedDate: '2024-01-15' },
      ],
      lastVerifiedAt: '2025-02-15',
    },
    {
      slug: 'hawassa-industrial-park',
      name: 'Hawassa Industrial Park (HIP)',
      description:
        'Eco-industrial manufacturing park in Sidama Region featuring zero-liquid-discharge wastewater treatment for textile, garment, and light manufacturing.',
      sector: 'industrial_park',
      region: 'Sidama',
      locationName: 'Hawassa, Sidama Region',
      latitude: 7.0621,
      longitude: 38.4763,
      responsibleOrg: 'Industrial Parks Development Corporation (IPDC)',
      announcedDate: '2015-07-01',
      estimatedInvestment: 'Approx. $250M (Phase 1 state infrastructure)',
      fundingInfo: 'Government of Ethiopia infrastructure development via IPDC.',
      status: 'Operational',
      completionSummary:
        'Operational manufacturing hub transitioning toward Special Economic Zone (SEZ) framework; occupancy fluctuates with export market access.',
      expectedBenefits:
        'Industrial job creation and export-oriented manufacturing.',
      verificationStatus: 'CORROBORATED',
      dataOrigin: 'seed_reference',
      disputeNotes:
        'US AGOA suspension in 2022 affected several apparel tenants, driving diversification.',
      milestones: [
        { date: '2016-07-13', title: 'Official inauguration of Phase 1 factory sheds', status: 'Completed' },
        { date: '2024-11-01', title: 'Special Economic Zone (SEZ) regulatory alignment', status: 'Completed' },
      ],
      supportingSources: [
        { name: 'Ethiopian Investment Commission', url: 'https://www.investethiopia.gov.et/', publishedDate: '2024-11-05' },
      ],
      lastVerifiedAt: '2025-02-20',
    },
    {
      slug: 'koysha-hydroelectric-power-project',
      name: 'Koysha Hydroelectric Project',
      description:
        'Large-scale hydroelectric dam and power station on the Omo River downstream of Gilgel Gibe III, engineered for roughly 1,800–2,160 MW capacity.',
      sector: 'energy',
      region: 'South West Ethiopia',
      locationName: 'Omo River Basin, South West Ethiopia Peoples’ Region',
      latitude: 6.5667,
      longitude: 36.5667,
      responsibleOrg: 'Ethiopian Electric Power (EEP)',
      announcedDate: '2016-03-01',
      estimatedInvestment: 'Approx. €2.5B (reported contract estimate)',
      fundingInfo: 'State-backed power infrastructure financing and contractor credit arrangements.',
      status: 'Under construction',
      completionSummary:
        'Civil and roller-compacted concrete dam works underway; not yet operational.',
      expectedBenefits:
        'Adds substantial clean hydroelectric capacity to support national and regional grids.',
      verificationStatus: 'CORROBORATED',
      dataOrigin: 'seed_reference',
      disputeNotes: null,
      milestones: [
        { date: '2016-03-28', title: 'EPC contract signed and early site mobilization', status: 'Completed' },
        { date: '2024-06-01', title: 'Main dam body and civil works ongoing', status: 'Under construction' },
      ],
      supportingSources: [
        { name: 'Ethiopian News Agency', url: 'https://www.ena.et/web/eng', publishedDate: '2024-06-15' },
      ],
      lastVerifiedAt: '2025-02-10',
    },
    {
      slug: 'bishoftu-greenfield-mega-airport-project',
      name: 'Bishoftu International Greenfield Airport Project',
      description:
        'Planned multi-runway international aviation hub near Bishoftu led by Ethiopian Airlines Group to supplement Addis Ababa Bole International Airport capacity.',
      sector: 'airport',
      region: 'Oromia',
      locationName: 'Bishoftu (Abusera), Oromia Region',
      latitude: 8.7523,
      longitude: 38.9785,
      responsibleOrg: 'Ethiopian Airlines Group',
      announcedDate: '2024-08-09',
      estimatedInvestment: 'Estimated $6.0B – $7.8B (Phase 1 estimates)',
      fundingInfo: 'Ethiopian Airlines Group equity and multilateral/international aviation finance under structuring.',
      status: 'Procurement',
      completionSummary:
        'Engineering design and multilateral financing structuring announced; airport construction is not yet completed.',
      expectedBenefits:
        'Expands annual passenger handling capacity beyond Bole International Airport’s altitude and runway constraints.',
      verificationStatus: 'CORROBORATED',
      dataOrigin: 'seed_reference',
      disputeNotes:
        'Estimated phase costs vary between $6B and $7.8B across initial announcements.',
      milestones: [
        { date: '2024-08-09', title: 'Design & engineering agreement signed', status: 'Completed' },
        { date: '2025-03-01', title: 'Multilateral financing structuring', status: 'Procurement' },
      ],
      supportingSources: [
        { name: 'BBC News Africa', url: 'https://www.bbc.com/news/world-africa', publishedDate: '2024-08-12' },
      ],
      lastVerifiedAt: '2025-03-05',
    },
    {
      slug: 'modjo-hawassa-expressway-corridor',
      name: 'Modjo–Hawassa Expressway Corridor',
      description:
        '202 km multi-lane toll expressway linking Modjo along the Addis–Adama expressway southward to Hawassa via Ziway and Arsi Negele.',
      sector: 'transport',
      region: 'Oromia / Sidama',
      locationName: 'Modjo – Batu (Ziway) – Hawassa Corridor',
      latitude: 7.9267,
      longitude: 38.7167,
      responsibleOrg: 'Ethiopian Roads Administration (ERA)',
      announcedDate: '2016-01-01',
      estimatedInvestment: 'Multi-lot multilateral & sovereign financing',
      fundingInfo: 'Co-financed by World Bank, African Development Bank, China Exim, and Korean EDCF.',
      status: 'Under construction',
      completionSummary:
        'Modjo–Meki–Ziway segments open to traffic; southern Arsi Negele–Hawassa lots completing finishing works.',
      expectedBenefits:
        'Cuts freight and passenger transit times along Ethiopia’s central Rift Valley spine.',
      verificationStatus: 'CORROBORATED',
      dataOrigin: 'seed_reference',
      disputeNotes: null,
      milestones: [
        { date: '2021-10-01', title: 'Modjo–Meki–Batu (Ziway) lots opened', status: 'Completed' },
        { date: '2025-01-01', title: 'Batu–Arsi Negele–Hawassa finishing sections', status: 'Under construction' },
      ],
      supportingSources: [
        { name: 'World Bank', url: 'https://www.worldbank.org/en/country/ethiopia', publishedDate: '2024-05-12' },
      ],
      lastVerifiedAt: '2025-02-18',
    },
  ]);

  await db.insert(mapLocations).values([
    {
      name: 'Addis Ababa (Finfinne)',
      category: 'region_capital',
      region: 'Addis Ababa (Chartered City)',
      latitude: 9.0054,
      longitude: 38.7636,
      summary: 'Capital of Ethiopia and headquarters of the African Union and UNECA.',
      sourceName: 'Ethiopian Statistical Service',
      sourceUrl: 'https://ess.gov.et/',
    },
    {
      name: 'Dire Dawa',
      category: 'business_hub',
      region: 'Dire Dawa (Chartered City)',
      latitude: 9.5931,
      longitude: 41.8661,
      summary: 'Eastern trade, railway logistics, and industrial park gateway linking to Djibouti.',
      sourceName: 'Ethiopian Investment Commission',
      sourceUrl: 'https://www.investethiopia.gov.et/',
    },
    {
      name: 'Bahir Dar',
      category: 'region_capital',
      region: 'Amhara',
      latitude: 11.5742,
      longitude: 37.3614,
      summary: 'Capital of Amhara Region at the southern shore of Lake Tana and source of the Blue Nile.',
      sourceName: 'UNESCO / Regional Portal',
      sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    },
    {
      name: 'Mekelle',
      category: 'region_capital',
      region: 'Tigray',
      latitude: 13.4967,
      longitude: 39.4753,
      summary: 'Capital of Tigray Region, northern university and industrial center.',
      sourceName: 'Ethiopian Statistical Service',
      sourceUrl: 'https://ess.gov.et/',
    },
    {
      name: 'Hawassa',
      category: 'region_capital',
      region: 'Sidama',
      latitude: 7.0621,
      longitude: 38.4763,
      summary: 'Capital of Sidama Region, Rift Valley lakeside city and flagship textile park hub.',
      sourceName: 'IPDC / EIC',
      sourceUrl: 'https://www.investethiopia.gov.et/',
    },
    {
      name: 'Adama (Nazreth)',
      category: 'industrial_park',
      region: 'Oromia',
      latitude: 8.54,
      longitude: 39.27,
      summary: 'Major Oromia commercial node along the Addis–Djibouti expressway and railway corridor.',
      sourceName: 'EIC',
      sourceUrl: 'https://www.investethiopia.gov.et/',
    },
    {
      name: 'Rock-Hewn Churches of Lalibela',
      category: 'tourism',
      region: 'Amhara',
      latitude: 12.0317,
      longitude: 39.0411,
      summary: 'UNESCO World Heritage site comprising 11 medieval monolithic cave churches.',
      sourceName: 'UNESCO World Heritage Centre',
      sourceUrl: 'https://whc.unesco.org/en/list/18',
    },
    {
      name: 'Simien Mountains National Park',
      category: 'tourism',
      region: 'Amhara',
      latitude: 13.1833,
      longitude: 38.0667,
      summary: 'UNESCO natural heritage plateau home to Walia ibex, Gelada baboons, and Ras Dashen.',
      sourceName: 'UNESCO World Heritage Centre',
      sourceUrl: 'https://whc.unesco.org/en/list/9',
    },
    {
      name: 'Bale Mountains National Park',
      category: 'tourism',
      region: 'Oromia',
      latitude: 6.8333,
      longitude: 39.75,
      summary: 'Inscribed on the UNESCO World Heritage List in 2023; habitat of the Ethiopian wolf.',
      sourceName: 'UNESCO World Heritage Centre',
      sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    },
    {
      name: 'Harar Jugol Fortified Historic Town',
      category: 'tourism',
      region: 'Harari',
      latitude: 9.3139,
      longitude: 42.1181,
      summary: 'Historic walled city and UNESCO World Heritage cultural crossroads in eastern Ethiopia.',
      sourceName: 'UNESCO World Heritage Centre',
      sourceUrl: 'https://whc.unesco.org/en/list/1189',
    },
    {
      name: 'Axum Archaeological Sites',
      category: 'tourism',
      region: 'Tigray',
      latitude: 14.1211,
      longitude: 38.7234,
      summary: 'Ancient capital of the Aksumite Empire featuring carved granite stelae.',
      sourceName: 'UNESCO World Heritage Centre',
      sourceUrl: 'https://whc.unesco.org/en/list/15',
    },
    {
      name: 'Yirgacheffe & Gedeo Coffee Highlands',
      category: 'agriculture',
      region: 'South Ethiopia',
      latitude: 6.1619,
      longitude: 38.2056,
      summary: 'Globally renowned Arabica coffee agroforestry region and Gedeo Cultural Landscape.',
      sourceName: 'UNESCO / Coffee & Tea Authority',
      sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    },
    {
      name: 'Jimma Coffee & Agro-Research Hub',
      category: 'agriculture',
      region: 'Oromia',
      latitude: 7.6734,
      longitude: 36.8344,
      summary: 'Western Oromia agricultural research center and origin hub for forest Arabica coffee.',
      sourceName: 'Ethiopian Agricultural Research',
      sourceUrl: 'https://ess.gov.et/',
    },
    {
      name: 'Bole Lemi Industrial Park',
      category: 'industrial_park',
      region: 'Addis Ababa',
      latitude: 8.972,
      longitude: 38.854,
      summary: 'Addis Ababa export manufacturing zone focused on garments, leather, and pharmaceuticals.',
      sourceName: 'Ethiopian Investment Commission',
      sourceUrl: 'https://www.investethiopia.gov.et/',
    },
    {
      name: 'Modjo Dry Port & Logistics Terminal',
      category: 'transport',
      region: 'Oromia',
      latitude: 8.5867,
      longitude: 39.1211,
      summary: 'Primary inland dry port handling containerized freight on the Djibouti corridor.',
      sourceName: 'Ethiopian Shipping & Logistics',
      sourceUrl: 'https://www.ena.et/web/eng',
    },
    {
      name: 'Grand Ethiopian Renaissance Dam (Guba)',
      category: 'energy',
      region: 'Benishangul-Gumuz',
      latitude: 11.2156,
      longitude: 35.0928,
      summary: 'Major hydroelectric dam site on the Blue Nile (Abay) River.',
      sourceName: 'Ethiopian Electric Power',
      sourceUrl: 'https://www.ena.et/web/eng',
    },
  ]);

  await ensureCanonicalKnowledgeGraph();
  await ensureCorroboratedClaimsBaseline();
  await ensurePhase3BDomainData();
  await ensurePhase3DData();
  seededOnce = true;
}

export { upsertSourceRegistry };

          AND published_at > to_char(CURRENT_DATE, 'YYYY-MM-DD')`
      )
    );
}

export async function ensureInitialSeed(): Promise<void> {
  if (seededOnce) return;

  const sourceByDomain = await upsertSourceRegistry();
  await ensureEvidenceQualityBaseline();

  // Ensure existing initial seed rows are explicitly flagged as seed_reference (honest provenance)
  const [{ value: existingRecords }] = await db.select({ value: count() }).from(knowledgeRecords);

  if (existingRecords > 0) {
    await ensureCanonicalKnowledgeGraph();
    await ensureCorroboratedClaimsBaseline();
    await ensurePhase3BDomainData();
    await ensurePhase3DData();
    seededOnce = true;
    return;
  }

  await db.insert(economicIndicators).values([
    {
      code: 'WB_GDP_GROWTH',
      label: 'Real GDP Growth (Annual %)',
      value: 'Not available — awaiting live World Bank API sync',
      unit: 'Annual % change',
      reportingPeriod: 'No validated reference year — pending live sync',
      sourceName: 'World Bank Open Data',
      sourceUrl: 'https://data.worldbank.org/country/ethiopia',
      updatedDate: '2026-11-29',
      verificationStatus: 'PENDING',
      dataOrigin: 'seed_reference',
      category: 'macro',
      notes: 'Legacy seed value withheld because its reference year is not validated. Populate only from World Bank API indicator NY.GDP.MKTP.KD.ZG; updatedDate records this seed review, not a statistical release date.',
    },
    {
      code: 'WB_GDP_CURRENT_USD',
      label: 'Gross Domestic Product (Current USD)',
      value: 'Not available — awaiting live World Bank API sync',
      unit: 'USD Billions',
      reportingPeriod: 'No validated reference year — pending live sync',
      sourceName: 'World Bank Open Data',
      sourceUrl: 'https://data.worldbank.org/indicator/NY.GDP.MKTP.CD?locations=ET',
      updatedDate: '2026-11-29',
      verificationStatus: 'PENDING',
      dataOrigin: 'seed_reference',
      category: 'macro',
      notes: 'Legacy seed value withheld because its reference year is not validated. Populate only from World Bank API indicator NY.GDP.MKTP.CD; updatedDate records this seed review, not a statistical release date.',
    },
    {
      code: 'WB_POPULATION',
      label: 'Population',
      value: 'Not available — awaiting live World Bank API sync',
      unit: 'Millions of residents',
      reportingPeriod: 'No validated reference year — pending live sync',
      sourceName: 'World Bank / UN Population Division',
      sourceUrl: 'https://data.worldbank.org/indicator/SP.POP.TOTL?locations=ET',
      updatedDate: '2026-11-29',
      verificationStatus: 'PENDING',
      dataOrigin: 'seed_reference',
      category: 'macro',
      notes: 'Legacy seed value withheld because its reference year is not validated. Populate only from World Bank API indicator SP.POP.TOTL; updatedDate records this seed review, not a statistical release date.',
    },
    {
      code: 'NBE_FX_REGIME',
      label: 'Exchange Rate Regime',
      value: 'Market-Determined Float',
      unit: 'Policy Directive',
      reportingPeriod: 'Effective July 29, 2024 – Present',
      sourceName: 'National Bank of Ethiopia',
      sourceUrl: 'https://nbe.gov.et/',
      updatedDate: '2026-11-29',
      verificationStatus: 'PENDING',
      dataOrigin: 'seed_reference',
      category: 'monetary',
      notes: 'NBE transitioned the Ethiopian Birr (ETB) to a market-clearing exchange rate framework.',
    },
    {
      code: 'IMF_PROGRAM_ECF',
      label: 'IMF Extended Credit Facility (ECF)',
      value: '$3.4B',
      unit: '4-Year Arrangement',
      reportingPeriod: 'Approved July 2024',
      sourceName: 'International Monetary Fund',
      sourceUrl: 'https://www.imf.org/en/Countries/ETH',
      updatedDate: '2026-11-29',
      verificationStatus: 'PENDING',
      dataOrigin: 'seed_reference',
      category: 'investment',
      notes: 'Supports macroeconomic stabilization, FX reform, and external debt restructuring.',
    },
    {
      code: 'ESS_INFLATION_NOTE',
      label: 'Official National CPI Inflation (ESS)',
      value: 'Awaiting Direct ESS Feed',
      unit: 'Monthly YoY %',
      reportingPeriod: 'Pending Direct Portal Sync',
      sourceName: 'Ethiopian Statistical Service (ESS)',
      sourceUrl: 'https://ess.gov.et/',
      updatedDate: '2025-02-15',
      verificationStatus: 'PENDING',
      dataOrigin: 'seed_reference',
      category: 'monetary',
      notes: 'Ethiopian Statistical Service portal (ess.gov.et) currently exposes no public API and times out from cloud hosts; IMF CPI forecasts are tracked separately under IMF_CPI_INFLATION.',
    },
  ]);

  const knowledgeSeed = [
    {
      slug: 'ethiopia-major-exports-commodities-profile',
      title: 'Ethiopia Major Exports & Agricultural Commodity Profile',
      summary:
        'Coffee remains Ethiopia’s largest merchandise export earner, followed by oilseeds (sesame), cut flowers, gold, pulses, khat, textiles, and electricity exports to neighboring East African grids.',
      content:
        'Ethiopia’s merchandise export structure is anchored by agricultural commodities alongside light manufacturing and regional power exports. Arabica coffee—grown primarily in Oromia, Sidama, and South West Ethiopia—accounts for the largest share of goods export revenue. Oilseeds (notably sesame), pulses, and horticultural exports (cut flowers from Ziway, Bishoftu, and Holleta corridors) form key non-coffee pillars. In services, Ethiopian Airlines international passenger and cargo operations generate substantial foreign exchange.',
      domain: 'business',
      recordType: 'briefing',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'National',
      sourceId: sourceByDomain.get('api.worldbank.org') ?? null,
      sourceName: 'World Bank & National Bank of Ethiopia (Reference Baseline)',
      sourceUrl: 'https://data.worldbank.org/country/ethiopia',
      publishedAt: '2025-03-10',
      reportingPeriod: 'Curated Reference Baseline',
      entities: {
        organizations: ['National Bank of Ethiopia', 'Ethiopian Airlines'],
        locations: ['Oromia', 'Sidama', 'Ziway', 'Bishoftu'],
        projects: [],
        topics: ['Exports', 'Coffee', 'Horticulture', 'Oilseeds'],
      },
      evidence: [
        {
          claim: 'Coffee, oilseeds, and cut flowers lead Ethiopia’s merchandise export basket.',
          stance: 'supports',
          sourcePublisher: 'World Bank Ethiopia Overview',
          sourceUrl: 'https://www.worldbank.org/en/country/ethiopia/overview',
          excerpt: 'Agriculture employs the majority of Ethiopia’s workforce and leads goods exports.',
          publishedDate: '2025-03-10',
          confidenceStatus: 'PUBLISHED',
        },
      ],
    },
    {
      slug: 'ethiopia-foreign-investment-establishment-guide',
      title: 'Establishing a Foreign Investment Enterprise in Ethiopia (EIC Framework)',
      summary:
        'Foreign investors register through the Ethiopian Investment Commission (EIC) under Investment Proclamation No. 1180/2020 and Regulation No. 474/2020 using a negative-list market access framework.',
      content:
        'Under Ethiopia’s Investment Proclamation No. 1180/2020 and Regulation No. 474/2020, standard foreign enterprise establishment requires verifying sector eligibility, meeting statutory minimum capital thresholds ($200,000 wholly foreign-owned or $150,000 joint venture under standard provisions), securing commercial registration and an investment permit via EIC, obtaining a TIN, and registering foreign capital inflows with the National Bank of Ethiopia. Verify latest directives directly with EIC before committing capital.',
      domain: 'investment',
      recordType: 'guide',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'National',
      sourceId: sourceByDomain.get('investethiopia.gov.et') ?? null,
      sourceName: 'Ethiopian Investment Commission (Reference Baseline)',
      sourceUrl: 'https://www.investethiopia.gov.et/',
      publishedAt: '2025-02-01',
      reportingPeriod: 'Proclamation 1180/2020 Reference',
      entities: {
        organizations: ['Ethiopian Investment Commission', 'National Bank of Ethiopia'],
        locations: ['Addis Ababa'],
        projects: ['EIC One-Stop Service'],
        topics: ['FDI', 'Business Registration', 'Proclamation 1180/2020'],
      },
      evidence: [],
    },
    {
      slug: 'ethiopia-economic-reform-fx-liberalization-2024',
      title: 'Macroeconomic Reform, Birr Float & IMF ECF Program Analysis',
      summary:
        'In July 2024 Ethiopia adopted a market-determined exchange rate and secured a $3.4B IMF Extended Credit Facility, generating debate over transitional inflation versus improved FX liquidity.',
      content:
        'On July 29, 2024, the National Bank of Ethiopia transitioned the Ethiopian Birr (ETB) to a market-determined exchange rate regime, paired with an IMF Extended Credit Facility ($3.4B). Official institutions emphasize improved formal FX liquidity and reduced parallel-market premiums, whereas domestic manufacturers and household surveys report transitional import cost and inflationary pressures.',
      domain: 'economy',
      recordType: 'analysis',
      verificationStatus: 'DISPUTED',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'National',
      sourceId: sourceByDomain.get('nbe.gov.et') ?? null,
      sourceName: 'National Bank of Ethiopia / IMF / Domestic Media (Reference)',
      sourceUrl: 'https://nbe.gov.et/',
      publishedAt: '2025-01-20',
      reportingPeriod: '2024–2025 Reform Cycle',
      entities: {
        organizations: ['National Bank of Ethiopia', 'International Monetary Fund'],
        locations: ['Addis Ababa'],
        projects: ['Homegrown Economic Reform Agenda 2.0'],
        topics: ['Exchange Rate', 'IMF ECF', 'Inflation'],
      },
      evidence: [
        {
          claim: 'NBE introduced market-clearing FX pricing on July 29, 2024.',
          stance: 'supports',
          sourcePublisher: 'National Bank of Ethiopia',
          sourceUrl: 'https://nbe.gov.et/',
          excerpt: 'Foreign exchange directive reform moves Ethiopia to a market-based exchange rate system.',
          publishedDate: '2024-07-29',
          confidenceStatus: 'PUBLISHED',
        },
        {
          claim: 'Short-term price pass-through and import cost adjustments remain contested across domestic industry surveys.',
          stance: 'disputes',
          sourcePublisher: 'The Reporter Ethiopia',
          sourceUrl: 'https://www.thereporterethiopia.com/',
          excerpt: 'Manufacturers report varying impacts from higher imported raw-material costs alongside improved formal FX access.',
          publishedDate: '2025-01-12',
          confidenceStatus: 'PUBLISHED',
        },
      ],
    },
    {
      slug: 'ethiopia-unesco-heritage-tourism-destinations',
      title: 'Ethiopia Cultural & Natural Heritage Destinations (UNESCO & National Parks)',
      summary:
        'Ethiopia hosts major UNESCO World Heritage Sites including Lalibela, Axum, Gondar, Simien Mountains, Bale Mountains, Harar Jugol, Konso, and Gedeo Cultural Landscape.',
      content:
        'Ethiopia’s tourism portfolio spans ancient architectural civilizations, highland ecosystems, and living cultural landscapes. In the north sit Lalibela, Axum, Gondar, and Simien Mountains National Park; in 2023 UNESCO inscribed Bale Mountains National Park and the Gedeo Cultural Landscape. Always verify regional travel advisories before booking domestic circuits.',
      domain: 'tourism',
      recordType: 'guide',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'Multi-Regional',
      sourceId: sourceByDomain.get('whc.unesco.org') ?? null,
      sourceName: 'UNESCO World Heritage Centre (Reference Baseline)',
      sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
      publishedAt: '2025-01-05',
      reportingPeriod: 'Reference Register',
      entities: {
        organizations: ['UNESCO'],
        locations: ['Lalibela', 'Axum', 'Gondar', 'Simien Mountains', 'Bale Mountains', 'Harar'],
        projects: [],
        topics: ['UNESCO Heritage', 'Tourism', 'National Parks'],
      },
      evidence: [],
    },
    {
      slug: 'ethiopia-history-geography-languages-overview',
      title: 'Ethiopia Discovery: Geography, Federal Regions, History & Languages',
      summary:
        'A Horn of Africa nation of 12 regional states and 2 chartered cities, spanning Afro-alpine highlands above 4,500m to the Danakil Depression, with over 80 spoken languages.',
      content:
        'Ethiopia borders Eritrea, Djibouti, Somalia, Kenya, South Sudan, and Sudan across ~1.1 million sq km. Administratively it comprises 12 regional states and 2 chartered cities (Addis Ababa and Dire Dawa). Major languages include Afaan Oromoo, Amharic, Tigrigna, Af-Somali, Sidamu Afoo, and Wolayttatto, alongside English in higher education and commerce.',
      domain: 'discovery',
      recordType: 'briefing',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'National',
      sourceId: sourceByDomain.get('ess.gov.et') ?? null,
      sourceName: 'Ethiopian Statistical Service (Reference Baseline)',
      sourceUrl: 'https://ess.gov.et/',
      publishedAt: '2025-01-15',
      reportingPeriod: 'Constitutional & Geographic Reference',
      entities: {
        organizations: ['African Union', 'Ethiopian Statistical Service'],
        locations: ['Addis Ababa', 'Dire Dawa', 'Oromia', 'Amhara', 'Tigray', 'Sidama'],
        projects: [],
        topics: ['Geography', 'History', 'Federal Regions', 'Languages'],
      },
      evidence: [],
    },
    {
      slug: 'ethiopia-higher-education-tvet-universities-overview',
      title: 'Higher Education, Public Universities & TVET System in Ethiopia',
      summary:
        'Ethiopia operates over 45 public universities alongside private colleges and a national Technical and Vocational Education and Training (TVET) framework.',
      content:
        'Coordinated by the Ministry of Education and Education and Training Authority (ETA), public universities include Addis Ababa, Jimma, Hawassa, Bahir Dar, Mekelle, Haramaya, and Adama Science and Technology University. Verify active scholarship deadlines directly with host institutions.',
      domain: 'education',
      recordType: 'briefing',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'National',
      sourceId: null,
      sourceName: 'Ministry of Education Ethiopia (Reference Baseline)',
      sourceUrl: 'https://www.aau.edu.et/',
      publishedAt: '2025-01-10',
      reportingPeriod: 'Academic Structure Reference',
      entities: {
        organizations: ['Addis Ababa University', 'Ministry of Education Ethiopia'],
        locations: ['Addis Ababa', 'Jimma', 'Hawassa', 'Bahir Dar'],
        projects: [],
        topics: ['Universities', 'TVET', 'Scholarships'],
      },
      evidence: [],
    },
    {
      slug: 'ethiopia-public-health-infrastructure-overview',
      title: 'Public Health System & Healthcare Infrastructure in Ethiopia',
      summary:
        'Ethiopia structures healthcare around primary health posts/centers, general hospitals, and specialized referral hospitals supported by the Health Extension Program and EPHI.',
      content:
        'Public healthcare delivery operates across primary, secondary, and tertiary tiers, supported by the Ethiopian Public Health Institute (EPHI) and international health partners including WHO. Content in KAKU Ethiopia is educational institutional intelligence only—never medical diagnosis or treatment.',
      domain: 'health',
      recordType: 'briefing',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'National',
      sourceId: sourceByDomain.get('www.who.int') ?? null,
      sourceName: 'WHO / EPHI (Reference Baseline)',
      sourceUrl: 'https://www.who.int/countries/eth',
      publishedAt: '2025-01-18',
      reportingPeriod: 'Public Health Overview',
      entities: {
        organizations: ['WHO Ethiopia', 'Ethiopian Public Health Institute'],
        locations: ['Addis Ababa'],
        projects: ['Health Extension Program'],
        topics: ['Public Health', 'Healthcare Infrastructure'],
      },
      evidence: [],
    },
    {
      slug: 'living-working-in-addis-ababa-practical-guide',
      title: 'Living & Working in Ethiopia: Addis Ababa Relocation & Practical Guide',
      summary:
        'Practical guidance for expatriates, researchers, and returning diaspora on residency/work permits, housing districts, Addis Ababa transport, and digital payments.',
      content:
        'Addis Ababa hosts the African Union and UNECA. International professionals require employment or investor residence permits via ICS and MoLS/EIC. Digital payments (Telebirr, CBE Birr, M-Pesa Ethiopia) are widely used across urban services.',
      domain: 'living',
      recordType: 'guide',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'Addis Ababa',
      sourceId: sourceByDomain.get('investethiopia.gov.et') ?? null,
      sourceName: 'EIC & ICS (Reference Baseline)',
      sourceUrl: 'https://www.investethiopia.gov.et/',
      publishedAt: '2025-02-05',
      reportingPeriod: 'Relocation Reference',
      entities: {
        organizations: ['Immigration and Citizenship Service', 'Ethio Telecom', 'Safaricom Ethiopia'],
        locations: ['Addis Ababa'],
        projects: [],
        topics: ['Work Permits', 'Housing', 'Mobile Money'],
      },
      evidence: [],
    },
    {
      slug: 'telecom-liberalization-digital-finance-ethiopia',
      title: 'Telecommunications Liberalization & Digital Financial Services Expansion',
      summary:
        'Ethiopia’s telecom and mobile money sector expanded following Safaricom Ethiopia’s entry, M-Pesa licensing, and Ethio Telecom’s Telebirr scale-up.',
      content:
        'Alongside state-owned Ethio Telecom (4G/5G and Telebirr), Safaricom Ethiopia operates commercial mobile services and M-Pesa financial services under Ethiopian Communications Authority and NBE licensing.',
      domain: 'news',
      recordType: 'analysis',
      verificationStatus: 'PENDING',
      reviewStatus: 'published',
      dataOrigin: 'seed_reference',
      isSeedData: true,
      language: 'en',
      region: 'National',
      sourceId: sourceByDomain.get('www.thereporterethiopia.com') ?? null,
      sourceName: 'ECA / Sector Reference Baseline',
      sourceUrl: 'https://www.thereporterethiopia.com/',
      publishedAt: '2025-02-22',
      reportingPeriod: 'Sector Reference',
      entities: {
        organizations: ['Ethiopian Communications Authority', 'Ethio Telecom', 'Safaricom Ethiopia'],
        locations: ['Addis Ababa', 'Dire Dawa', 'Hawassa'],
        projects: ['5G & Mobile Money Expansion'],
        topics: ['Telecommunications', 'Fintech'],
      },
      evidence: [],
    },
  ];

  for (const item of knowledgeSeed) {
    const [inserted] = await db
      .insert(knowledgeRecords)
      .values({
        slug: item.slug,
        title: item.title,
        summary: item.summary,
        content: item.content,
        domain: item.domain,
        recordType: item.recordType,
        verificationStatus: item.verificationStatus,
        reviewStatus: item.reviewStatus,
        dataOrigin: item.dataOrigin,
        isSeedData: item.isSeedData,
        language: item.language,
        region: item.region,
        sourceId: item.sourceId,
        sourceName: item.sourceName,
        sourceUrl: item.sourceUrl,
        contentHash: sha256(`${item.title}|${item.sourceUrl}`),
        publishedAt: item.publishedAt,
        reportingPeriod: item.reportingPeriod,
        entities: item.entities,
      })
      .returning();

    if (item.evidence.length > 0 && inserted) {
      await db.insert(claimEvidence).values(
        item.evidence.map((ev) => ({
          knowledgeRecordId: inserted.id,
          claim: ev.claim,
          stance: ev.stance,
          sourcePublisher: ev.sourcePublisher,
          sourceUrl: ev.sourceUrl,
          excerpt: ev.excerpt,
          publishedDate: ev.publishedDate,
          confidenceStatus: ev.confidenceStatus,
        }))
      );
    }
  }

  await db.insert(nationalProjects).values([
    {
      slug: 'grand-ethiopian-renaissance-dam-gerd',
      name: 'Grand Ethiopian Renaissance Dam (GERD)',
      description:
        'Hydroelectric power project on the Blue Nile (Abay) River designed for over 5,150 MW capacity. Multiple turbines generate power while civil/electromechanical finalization remains tracked.',
      sector: 'dam',
      region: 'Benishangul-Gumuz',
      locationName: 'Guba, Benishangul-Gumuz Region',
      latitude: 11.2156,
      longitude: 35.0928,
      responsibleOrg: 'Ethiopian Electric Power (EEP)',
      announcedDate: '2011-04-02',
      estimatedInvestment: 'Approx. $4.8B – $5.0B (domestically financed)',
      fundingInfo: 'Financed domestically through public bonds, treasury allocations, and citizen contributions.',
      status: 'Under construction',
      completionSummary:
        'Several generating units actively feed the national grid; full multi-turbine commissioning and downstream diplomatic agreements remain ongoing.',
      expectedBenefits:
        'National baseload electricity expansion, industrial power supply, and regional grid exports.',
      verificationStatus: 'CORROBORATED',
      dataOrigin: 'seed_reference',
      disputeNotes:
        'Downstream riparian negotiations with Egypt and Sudan regarding drought-mitigation and operating rules remain disputed and actively reported.',
      milestones: [
        { date: '2011-04-02', title: 'Foundation stone laid at Guba', status: 'Completed' },
        { date: '2022-02-20', title: 'First turbine electricity generation initiated', status: 'Completed' },
        { date: '2024-08-25', title: 'Additional generating turbines synchronized to grid', status: 'Completed' },
        { date: '2025-12-31', title: 'Remaining upper-unit electromechanical commissioning', status: 'Under construction' },
      ],
      supportingSources: [
        { name: 'Ethiopian News Agency', url: 'https://www.ena.et/web/eng', publishedDate: '2024-08-25' },
        { name: 'BBC News Africa', url: 'https://www.bbc.com/news/world-africa', publishedDate: '2024-09-01' },
      ],
      lastVerifiedAt: '2025-03-01',
    },
    {
      slug: 'addis-ababa-djibouti-standard-gauge-railway',
      name: 'Addis Ababa–Djibouti Standard Gauge Railway',
      description:
        '752 km electrified standard-gauge freight and passenger railway connecting Addis Ababa (Sebeta) through Adama and Dire Dawa to the Port of Djibouti.',
      sector: 'railway',
      region: 'Oromia / Dire Dawa / Somali',
      locationName: 'Sebeta–Adama–Dire Dawa–Djibouti Corridor',
      latitude: 8.9806,
      longitude: 38.7578,
      responsibleOrg: 'Ethio-Djibouti Railway (EDR)',
      announcedDate: '2011-09-01',
      estimatedInvestment: 'Approx. $4.0B (Ethiopia & Djibouti segments)',
      fundingInfo: 'Ethiopian sovereign allocations and China Exim Bank credit facilities.',
      status: 'Operational',
      completionSummary:
        'Commercial freight and passenger operations active; ongoing focus on dry-port spur lines and logistics throughput.',
      expectedBenefits:
        'Reduces freight transit time between Addis Ababa and Red Sea maritime access.',
      verificationStatus: 'CORROBORATED',
      dataOrigin: 'seed_reference',
      disputeNotes: null,
      milestones: [
        { date: '2018-01-01', title: 'Full commercial freight & passenger operations launched', status: 'Completed' },
        { date: '2024-01-15', title: 'Transition to local Ethio-Djibouti joint management', status: 'Completed' },
      ],
      supportingSources: [
        { name: 'Ethiopian News Agency', url: 'https://www.ena.et/web/eng', publishedDate: '2024-01-15' },
      ],
      lastVerifiedAt: '2025-02-15',
    },
    {
      slug: 'hawassa-industrial-park',
      name: 'Hawassa Industrial Park (HIP)',
      description:
        'Eco-industrial manufacturing park in Sidama Region featuring zero-liquid-discharge wastewater treatment for textile, garment, and light manufacturing.',
      sector: 'industrial_park',
      region: 'Sidama',
      locationName: 'Hawassa, Sidama Region',
      latitude: 7.0621,
      longitude: 38.4763,
      responsibleOrg: 'Industrial Parks Development Corporation (IPDC)',
      announcedDate: '2015-07-01',
      estimatedInvestment: 'Approx. $250M (Phase 1 state infrastructure)',
      fundingInfo: 'Government of Ethiopia infrastructure development via IPDC.',
      status: 'Operational',
      completionSummary:
        'Operational manufacturing hub transitioning toward Special Economic Zone (SEZ) framework; occupancy fluctuates with export market access.',
      expectedBenefits:
        'Industrial job creation and export-oriented manufacturing.',
      verificationStatus: 'CORROBORATED',
      dataOrigin: 'seed_reference',
      disputeNotes:
        'US AGOA suspension in 2022 affected several apparel tenants, driving diversification.',
      milestones: [
        { date: '2016-07-13', title: 'Official inauguration of Phase 1 factory sheds', status: 'Completed' },
        { date: '2024-11-01', title: 'Special Economic Zone (SEZ) regulatory alignment', status: 'Completed' },
      ],
      supportingSources: [
        { name: 'Ethiopian Investment Commission', url: 'https://www.investethiopia.gov.et/', publishedDate: '2024-11-05' },
      ],
      lastVerifiedAt: '2025-02-20',
    },
    {
      slug: 'koysha-hydroelectric-power-project',
      name: 'Koysha Hydroelectric Project',
      description:
        'Large-scale hydroelectric dam and power station on the Omo River downstream of Gilgel Gibe III, engineered for roughly 1,800–2,160 MW capacity.',
      sector: 'energy',
      region: 'South West Ethiopia',
      locationName: 'Omo River Basin, South West Ethiopia Peoples’ Region',
      latitude: 6.5667,
      longitude: 36.5667,
      responsibleOrg: 'Ethiopian Electric Power (EEP)',
      announcedDate: '2016-03-01',
      estimatedInvestment: 'Approx. €2.5B (reported contract estimate)',
      fundingInfo: 'State-backed power infrastructure financing and contractor credit arrangements.',
      status: 'Under construction',
      completionSummary:
        'Civil and roller-compacted concrete dam works underway; not yet operational.',
      expectedBenefits:
        'Adds substantial clean hydroelectric capacity to support national and regional grids.',
      verificationStatus: 'CORROBORATED',
      dataOrigin: 'seed_reference',
      disputeNotes: null,
      milestones: [
        { date: '2016-03-28', title: 'EPC contract signed and early site mobilization', status: 'Completed' },
        { date: '2024-06-01', title: 'Main dam body and civil works ongoing', status: 'Under construction' },
      ],
      supportingSources: [
        { name: 'Ethiopian News Agency', url: 'https://www.ena.et/web/eng', publishedDate: '2024-06-15' },
      ],
      lastVerifiedAt: '2025-02-10',
    },
    {
      slug: 'bishoftu-greenfield-mega-airport-project',
      name: 'Bishoftu International Greenfield Airport Project',
      description:
        'Planned multi-runway international aviation hub near Bishoftu led by Ethiopian Airlines Group to supplement Addis Ababa Bole International Airport capacity.',
      sector: 'airport',
      region: 'Oromia',
      locationName: 'Bishoftu (Abusera), Oromia Region',
      latitude: 8.7523,
      longitude: 38.9785,
      responsibleOrg: 'Ethiopian Airlines Group',
      announcedDate: '2024-08-09',
      estimatedInvestment: 'Estimated $6.0B – $7.8B (Phase 1 estimates)',
      fundingInfo: 'Ethiopian Airlines Group equity and multilateral/international aviation finance under structuring.',
      status: 'Procurement',
      completionSummary:
        'Engineering design and multilateral financing structuring announced; airport construction is not yet completed.',
      expectedBenefits:
        'Expands annual passenger handling capacity beyond Bole International Airport’s altitude and runway constraints.',
      verificationStatus: 'CORROBORATED',
      dataOrigin: 'seed_reference',
      disputeNotes:
        'Estimated phase costs vary between $6B and $7.8B across initial announcements.',
      milestones: [
        { date: '2024-08-09', title: 'Design & engineering agreement signed', status: 'Completed' },
        { date: '2025-03-01', title: 'Multilateral financing structuring', status: 'Procurement' },
      ],
      supportingSources: [
        { name: 'BBC News Africa', url: 'https://www.bbc.com/news/world-africa', publishedDate: '2024-08-12' },
      ],
      lastVerifiedAt: '2025-03-05',
    },
    {
      slug: 'modjo-hawassa-expressway-corridor',
      name: 'Modjo–Hawassa Expressway Corridor',
      description:
        '202 km multi-lane toll expressway linking Modjo along the Addis–Adama expressway southward to Hawassa via Ziway and Arsi Negele.',
      sector: 'transport',
      region: 'Oromia / Sidama',
      locationName: 'Modjo – Batu (Ziway) – Hawassa Corridor',
      latitude: 7.9267,
      longitude: 38.7167,
      responsibleOrg: 'Ethiopian Roads Administration (ERA)',
      announcedDate: '2016-01-01',
      estimatedInvestment: 'Multi-lot multilateral & sovereign financing',
      fundingInfo: 'Co-financed by World Bank, African Development Bank, China Exim, and Korean EDCF.',
      status: 'Under construction',
      completionSummary:
        'Modjo–Meki–Ziway segments open to traffic; southern Arsi Negele–Hawassa lots completing finishing works.',
      expectedBenefits:
        'Cuts freight and passenger transit times along Ethiopia’s central Rift Valley spine.',
      verificationStatus: 'CORROBORATED',
      dataOrigin: 'seed_reference',
      disputeNotes: null,
      milestones: [
        { date: '2021-10-01', title: 'Modjo–Meki–Batu (Ziway) lots opened', status: 'Completed' },
        { date: '2025-01-01', title: 'Batu–Arsi Negele–Hawassa finishing sections', status: 'Under construction' },
      ],
      supportingSources: [
        { name: 'World Bank', url: 'https://www.worldbank.org/en/country/ethiopia', publishedDate: '2024-05-12' },
      ],
      lastVerifiedAt: '2025-02-18',
    },
  ]);

  await db.insert(mapLocations).values([
    {
      name: 'Addis Ababa (Finfinne)',
      category: 'region_capital',
      region: 'Addis Ababa (Chartered City)',
      latitude: 9.0054,
      longitude: 38.7636,
      summary: 'Capital of Ethiopia and headquarters of the African Union and UNECA.',
      sourceName: 'Ethiopian Statistical Service',
      sourceUrl: 'https://ess.gov.et/',
    },
    {
      name: 'Dire Dawa',
      category: 'business_hub',
      region: 'Dire Dawa (Chartered City)',
      latitude: 9.5931,
      longitude: 41.8661,
      summary: 'Eastern trade, railway logistics, and industrial park gateway linking to Djibouti.',
      sourceName: 'Ethiopian Investment Commission',
      sourceUrl: 'https://www.investethiopia.gov.et/',
    },
    {
      name: 'Bahir Dar',
      category: 'region_capital',
      region: 'Amhara',
      latitude: 11.5742,
      longitude: 37.3614,
      summary: 'Capital of Amhara Region at the southern shore of Lake Tana and source of the Blue Nile.',
      sourceName: 'UNESCO / Regional Portal',
      sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    },
    {
      name: 'Mekelle',
      category: 'region_capital',
      region: 'Tigray',
      latitude: 13.4967,
      longitude: 39.4753,
      summary: 'Capital of Tigray Region, northern university and industrial center.',
      sourceName: 'Ethiopian Statistical Service',
      sourceUrl: 'https://ess.gov.et/',
    },
    {
      name: 'Hawassa',
      category: 'region_capital',
      region: 'Sidama',
      latitude: 7.0621,
      longitude: 38.4763,
      summary: 'Capital of Sidama Region, Rift Valley lakeside city and flagship textile park hub.',
      sourceName: 'IPDC / EIC',
      sourceUrl: 'https://www.investethiopia.gov.et/',
    },
    {
      name: 'Adama (Nazreth)',
      category: 'industrial_park',
      region: 'Oromia',
      latitude: 8.54,
      longitude: 39.27,
      summary: 'Major Oromia commercial node along the Addis–Djibouti expressway and railway corridor.',
      sourceName: 'EIC',
      sourceUrl: 'https://www.investethiopia.gov.et/',
    },
    {
      name: 'Rock-Hewn Churches of Lalibela',
      category: 'tourism',
      region: 'Amhara',
      latitude: 12.0317,
      longitude: 39.0411,
      summary: 'UNESCO World Heritage site comprising 11 medieval monolithic cave churches.',
      sourceName: 'UNESCO World Heritage Centre',
      sourceUrl: 'https://whc.unesco.org/en/list/18',
    },
    {
      name: 'Simien Mountains National Park',
      category: 'tourism',
      region: 'Amhara',
      latitude: 13.1833,
      longitude: 38.0667,
      summary: 'UNESCO natural heritage plateau home to Walia ibex, Gelada baboons, and Ras Dashen.',
      sourceName: 'UNESCO World Heritage Centre',
      sourceUrl: 'https://whc.unesco.org/en/list/9',
    },
    {
      name: 'Bale Mountains National Park',
      category: 'tourism',
      region: 'Oromia',
      latitude: 6.8333,
      longitude: 39.75,
      summary: 'Inscribed on the UNESCO World Heritage List in 2023; habitat of the Ethiopian wolf.',
      sourceName: 'UNESCO World Heritage Centre',
      sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    },
    {
      name: 'Harar Jugol Fortified Historic Town',
      category: 'tourism',
      region: 'Harari',
      latitude: 9.3139,
      longitude: 42.1181,
      summary: 'Historic walled city and UNESCO World Heritage cultural crossroads in eastern Ethiopia.',
      sourceName: 'UNESCO World Heritage Centre',
      sourceUrl: 'https://whc.unesco.org/en/list/1189',
    },
    {
      name: 'Axum Archaeological Sites',
      category: 'tourism',
      region: 'Tigray',
      latitude: 14.1211,
      longitude: 38.7234,
      summary: 'Ancient capital of the Aksumite Empire featuring carved granite stelae.',
      sourceName: 'UNESCO World Heritage Centre',
      sourceUrl: 'https://whc.unesco.org/en/list/15',
    },
    {
      name: 'Yirgacheffe & Gedeo Coffee Highlands',
      category: 'agriculture',
      region: 'South Ethiopia',
      latitude: 6.1619,
      longitude: 38.2056,
      summary: 'Globally renowned Arabica coffee agroforestry region and Gedeo Cultural Landscape.',
      sourceName: 'UNESCO / Coffee & Tea Authority',
      sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    },
    {
      name: 'Jimma Coffee & Agro-Research Hub',
      category: 'agriculture',
      region: 'Oromia',
      latitude: 7.6734,
      longitude: 36.8344,
      summary: 'Western Oromia agricultural research center and origin hub for forest Arabica coffee.',
      sourceName: 'Ethiopian Agricultural Research',
      sourceUrl: 'https://ess.gov.et/',
    },
    {
      name: 'Bole Lemi Industrial Park',
      category: 'industrial_park',
      region: 'Addis Ababa',
      latitude: 8.972,
      longitude: 38.854,
      summary: 'Addis Ababa export manufacturing zone focused on garments, leather, and pharmaceuticals.',
      sourceName: 'Ethiopian Investment Commission',
      sourceUrl: 'https://www.investethiopia.gov.et/',
    },
    {
      name: 'Modjo Dry Port & Logistics Terminal',
      category: 'transport',
      region: 'Oromia',
      latitude: 8.5867,
      longitude: 39.1211,
      summary: 'Primary inland dry port handling containerized freight on the Djibouti corridor.',
      sourceName: 'Ethiopian Shipping & Logistics',
      sourceUrl: 'https://www.ena.et/web/eng',
    },
    {
      name: 'Grand Ethiopian Renaissance Dam (Guba)',
      category: 'energy',
      region: 'Benishangul-Gumuz',
      latitude: 11.2156,
      longitude: 35.0928,
      summary: 'Major hydroelectric dam site on the Blue Nile (Abay) River.',
      sourceName: 'Ethiopian Electric Power',
      sourceUrl: 'https://www.ena.et/web/eng',
    },
  ]);

  await ensureCanonicalKnowledgeGraph();
  await ensureCorroboratedClaimsBaseline();
  await ensurePhase3BDomainData();
  await ensurePhase3DData();
  seededOnce = true;
}

export { upsertSourceRegistry };
