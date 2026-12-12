import { db } from '../db/index.ts';
import { sources } from '../db/schema.ts';

/**
 * Initial national source register.
 *
 * These are collection endpoints, not a claim that any source endorses KAKU.
 * Feed items are stored as UNVERIFIED editorial candidates. Publisher terms,
 * attribution and reuse rights must be reviewed before any excerpt is republished.
 * Source registration is idempotent and never overwrites editor-managed rows.
 */
const NATIONAL_SOURCES = [
  {
    name: 'World Bank Ethiopia Indicators',
    domain: 'api.worldbank.org',
    feedUrl: 'https://api.worldbank.org/v2/country/ETH/indicator/NY.GDP.MKTP.CD?format=json',
    category: 'international_organization',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'World Bank',
    sourceType: 'api',
    integrationMethod: 'world_bank_ethiopia_api',
    accessNotes: 'Structured World Bank API adapter. Values remain subject to source publication-date and evidence-provenance review.',
  },
  {
    name: 'IMF Ethiopia DataMapper',
    domain: 'www.imf.org',
    feedUrl: 'https://www.imf.org/external/datamapper/',
    category: 'international_organization',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'International Monetary Fund',
    sourceType: 'api',
    integrationMethod: 'imf_datamapper_api',
    accessNotes: 'Structured IMF DataMapper adapter. Forecasts and projections must remain labelled as such, not national actuals.',
  },
  {
    name: 'Crossref Ethiopia Scholarly Works',
    domain: 'api.crossref.org',
    feedUrl: 'https://api.crossref.org/works?query=Ethiopia&rows=100',
    category: 'international_organization',
    country: 'International',
    language: 'en',
    publisher: 'Crossref',
    sourceType: 'api',
    integrationMethod: 'crossref_works_api',
    accessNotes: 'Scholarly metadata discovery. Records are unverified leads; publication metadata does not establish claim validity or peer-review status.',
  },
  {
    name: 'Wikipedia Ethiopia Research Leads',
    domain: 'en.wikipedia.org',
    feedUrl: 'https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=Ethiopia&format=json&utf8=1&srlimit=15',
    category: 'community_encyclopedia',
    country: 'International',
    language: 'en',
    publisher: 'Wikipedia contributors',
    sourceType: 'api',
    integrationMethod: 'wikipedia_search_api',
    accessNotes: 'Community-edited secondary discovery leads only. Wikipedia text is CC BY-SA; preserve attribution and source links and comply with licence terms. Inspect cited primary sources. Never treat Wikipedia as a primary authority or auto-publish its claims.',
  },
  {
    name: 'FAO Newsroom',
    domain: 'www.fao.org',
    feedUrl: 'https://www.fao.org/feeds/fao-newsroom-rss',
    category: 'international_organization',
    country: 'International',
    language: 'en',
    publisher: 'Food and Agriculture Organization of the United Nations',
    sourceType: 'rss',
    integrationMethod: 'rss_metadata_and_excerpt',
    accessNotes: 'Global agriculture and food-systems feed; only Ethiopia-relevant items are retained. Link to original; review attribution and reuse terms before republication.',
  },
  {
    name: 'WHO Newsroom',
    domain: 'www.who.int',
    feedUrl: 'https://www.who.int/rss-feeds/news-english.xml',
    category: 'international_organization',
    country: 'International',
    language: 'en',
    publisher: 'World Health Organization',
    sourceType: 'rss',
    integrationMethod: 'rss_metadata_and_excerpt',
    accessNotes: 'Global public-health feed; only Ethiopia-relevant items are retained. Link to original; check WHO licence and non-commercial restrictions before reuse.',
  },
  {
    name: 'UN News Africa',
    domain: 'news.un.org',
    feedUrl: 'https://news.un.org/feed/subscribe/en/news/region/africa/feed/rss.xml',
    category: 'international_organization',
    country: 'International',
    language: 'en',
    publisher: 'United Nations News',
    sourceType: 'rss',
    integrationMethod: 'rss_metadata_and_excerpt',
    accessNotes: 'UN News Africa feed. Retain Ethiopia-relevant items only; official UN reporting is not a substitute for Ethiopian legal or statistical records.',
  },
  {
    name: 'Ethiopia Insight',
    domain: 'ethiopia-insight.com',
    feedUrl: 'https://ethiopia-insight.com/feed',
    category: 'independent_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'Ethiopia Insight',
    sourceType: 'rss',
    integrationMethod: 'rss_metadata_and_excerpt',
    accessNotes: 'Independent Ethiopian analysis and reporting. Preserve opinion/analysis classification and link to original publication.',
  },
  {
    name: 'Addis Fortune',
    domain: 'addisfortune.news',
    feedUrl: 'https://addisfortune.news/feed/',
    category: 'independent_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'Addis Fortune',
    sourceType: 'rss',
    integrationMethod: 'rss_metadata_and_excerpt',
    accessNotes: 'Independent Ethiopian business and economy reporting. Headlines are leads, not verified financial data.',
  },
  {
    name: 'AllAfrica Ethiopia',
    domain: 'allafrica.com',
    feedUrl: 'https://allafrica.com/tools/headlines/rdf/ethiopia/headlines.rdf',
    category: 'independent_international',
    country: 'International',
    language: 'en',
    publisher: 'AllAfrica',
    sourceType: 'rss',
    integrationMethod: 'rss_metadata_and_excerpt',
    accessNotes: 'Regional news aggregator for Ethiopia. Follow links to original publishers; AllAfrica is not the primary source for every item.',
  },
  {
    name: 'Ethiopian News Agency',
    domain: 'www.ena.et',
    feedUrl: 'https://www.ena.et/web/eng',
    category: 'official_ethiopian',
    country: 'Ethiopia',
    language: 'en',
    publisher: 'Ethiopian News Agency',
    sourceType: 'web_public',
    integrationMethod: 'approved_headline_link_extractor',
    accessNotes: 'Official Ethiopian news agency. Current adapter captures headline and link only; no claim is verified from a headline alone.',
  },
  {
    name: 'World Trade Organization News',
    domain: 'www.wto.org',
    feedUrl: 'https://www.wto.org/library/rss/latest_news_e.xml',
    category: 'international_organization',
    country: 'International',
    language: 'en',
    publisher: 'World Trade Organization',
    sourceType: 'rss',
    integrationMethod: 'rss_metadata_and_excerpt',
    accessNotes: 'Global trade feed; only Ethiopia-relevant items are retained. Distinguish official WTO material from national law or Ethiopian implementation.',
  },
  {
    name: 'BBC World News',
    domain: 'feeds.bbci.co.uk',
    feedUrl: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    category: 'independent_international',
    country: 'International',
    language: 'en',
    publisher: 'BBC News',
    sourceType: 'rss',
    integrationMethod: 'rss_metadata_and_excerpt',
    accessNotes: 'Independent international reporting. Only Ethiopia-relevant items are retained; secondary reporting is not primary official evidence.',
  },
] as const;

export async function ensureNationalSourceRegistry(): Promise<number> {
  const inserted = await db
    .insert(sources)
    .values(NATIONAL_SOURCES.map((source) => ({
      ...source,
      reliabilityTier: 'not_assessed',
      accessNotes: source.accessNotes,
      collectionFrequencyMinutes: 360,
      isActive: true,
      healthStatus: 'registered_unintegrated',
      requiresAuth: false,
    })))
    .onConflictDoNothing({ target: sources.domain })
    .returning({ id: sources.id });
  return inserted.length;
}

export function getNationalSourceRegistryDefinition() {
  return NATIONAL_SOURCES.map(({ name, domain, publisher, category, integrationMethod }) => ({
    name, domain, publisher, category, integrationMethod,
  }));
}
