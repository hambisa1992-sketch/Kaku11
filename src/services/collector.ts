import * as cheerio from 'cheerio';
import { lookup as dnsLookup } from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { XMLParser } from 'fast-xml-parser';
import { and, eq, lte, or, isNull, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  economicIndicators,
  economicIndicatorHistory,
  ingestionJobs,
  knowledgeRecords,
  knowledgeRecordVersions,
  sources,
} from '../db/schema.ts';
import { getSafeRedirectUrl, isPublicIpAddress, isSafeHttpUrl, sanitizeUntrustedText, sha256, slugify } from '../lib/security.ts';
import { normalizeGeographicScope } from '../lib/evidencePolicy.ts';
import { aiProvider } from './aiProvider.ts';
import { linkRecordToEntities } from './knowledgeGraph.ts';
import { deriveEvidenceClassification, deriveImplementationStatus } from './nationalMemory.ts';

async function archiveEconomicIndicatorBeforeUpdate(code: string): Promise<void> {
  const [existing] = await db.select().from(economicIndicators)
    .where(eq(economicIndicators.code, code)).limit(1);
  if (!existing) return;

  await db.insert(economicIndicatorHistory).values({
    indicatorCode: existing.code,
    snapshot: existing as unknown as Record<string, unknown>,
    sourcePublisher: existing.sourceName,
    sourceUrl: existing.sourceUrl,
    sourcePublishedAt: existing.sourcePublishedAt,
    geographicScope: existing.geographicScope,
    changeReason: 'Previous source-backed value archived before a new API collection update.',
  });
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  trimValues: true,
});

export interface ParsedFeedItem {
  title: string;
  link: string;
  pubDate: string | null;
  excerpt: string;
}

export function normalizePublicationDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString().slice(0, 10);
}

/** Correct the known EIC hostname typo without weakening TLS validation. */
export function normalizeCollectionFeedUrl(feedUrl: string, sourceDomain: string): string {
  if (sourceDomain !== 'investethiopia.gov.et') return feedUrl;
  try {
    const url = new URL(feedUrl);
    if (url.hostname === 'www.investethiopia.gov.et') {
      url.hostname = 'investethiopia.gov.et';
    }
    return url.toString();
  } catch {
    return feedUrl;
  }
}

/** Homepage reachability alone is not evidence that a source is being collected. */
export function sourceHealthAfterRun(extractionConfigured: boolean): string {
  return extractionConfigured ? 'active_collecting' : 'reachable_not_parsed';
}

export function normalizeCrossrefDateParts(dateParts: number[][] | undefined): string | null {
  const parts = dateParts?.[0];
  // A year-only or year-month publication date must not be fabricated into
  // January 1. Preserve unknown precision as unknown for editorial review.
  if (!parts || parts.length < 3) return null;
  const [year, month, day] = parts;
  if (
    !Number.isInteger(year) || year < 1000 ||
    !Number.isInteger(month) || month < 1 || month > 12 ||
    !Number.isInteger(day) || day < 1 || day > 31
  ) return null;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) return null;
  return parsed.toISOString().slice(0, 10);
}

export function stripHtmlToText(html: string): string {
  const $ = cheerio.load(html || '');
  $('script, style, iframe, noscript').remove();
  return sanitizeUntrustedText($.text(), 600);
}

/**
 * Remove common publisher access prompts from feed descriptions. A paywall,
 * cookie notice, or subscription prompt is not evidence about the article.
 * Keep the headline/link as a discovery reference when the excerpt is unusable.
 */
export function normalizeFeedExcerpt(value: string): string {
  const excerpt = sanitizeUntrustedText(value, 600);
  if (!excerpt) return '';
  const boilerplate = [
    /subscribe\s+(now|today|to|for)/i,
    /subscription\s+(is required|only|required|offer)/i,
    /sign\s+in\s+to\s+(read|continue|access)/i,
    /register\s+to\s+(read|continue|access)/i,
    /already\s+a\s+subscriber/i,
    /continue\s+reading\s+with\s+a\s+subscription/i,
    /enable\s+javascript\s+to\s+continue/i,
    /accept\s+(all\s+)?cookies/i,
    /your\s+privacy\s+is\s+important/i,
    /advertisement\s*$/i,
  ];
  if (boilerplate.some((pattern) => pattern.test(excerpt))) return '';
  if (/^(read more|click here|learn more|view article)\.?$/i.test(excerpt)) return '';
  return excerpt;
}

export function extractRssItems(xmlBody: string): ParsedFeedItem[] {
  const parsed = xmlParser.parse(xmlBody) as Record<string, unknown>;
  const items: ParsedFeedItem[] = [];

  // RSS 2.0 (<rss><channel><item>) OR RDF/RSS 1.0 (<rdf:RDF><item>)
  const rssChannel = (parsed.rss as { channel?: { item?: unknown } } | undefined)?.channel;
  const rdfRoot = parsed['rdf:RDF'] as { item?: unknown } | undefined;
  const rawRssItems = rssChannel?.item || rdfRoot?.item;

  if (rawRssItems) {
    const list = Array.isArray(rawRssItems) ? rawRssItems : [rawRssItems];
    for (const entry of list.slice(0, 20)) {
      const item = entry as Record<string, unknown>;
      const titleRaw =
        typeof item.title === 'object' && item.title !== null
          ? (item.title as Record<string, unknown>)['#text']
          : item.title;
      const titleDecoded = cheerio.load(`<span>${String(titleRaw || '')}</span>`).text();
      const title = sanitizeUntrustedText(titleDecoded, 280);
      const link = String(item.link || '').trim();
      const rawPubDate = item.pubDate || item['dc:date'];
      const pubDate = rawPubDate ? String(rawPubDate).trim() : null;
      const excerpt = normalizeFeedExcerpt(stripHtmlToText(
        String(item.description || item['content:encoded'] || item.summary || '')
      ));
      if (title && link && isSafeHttpUrl(link)) {
        items.push({ title, link, pubDate, excerpt });
      }
    }
  }

  // Atom (<feed><entry>)
  const atomFeed = parsed.feed as { entry?: unknown } | undefined;
  const rawAtomEntries = atomFeed?.entry;
  if (rawAtomEntries) {
    const list = Array.isArray(rawAtomEntries) ? rawAtomEntries : [rawAtomEntries];
    for (const entry of list.slice(0, 20)) {
      const item = entry as Record<string, unknown>;
      const titleRaw =
        typeof item.title === 'object' && item.title !== null
          ? (item.title as Record<string, unknown>)['#text']
          : item.title;
      const title = sanitizeUntrustedText(String(titleRaw || ''), 280);
      let link = '';
      if (typeof item.link === 'string') {
        link = item.link;
      } else if (Array.isArray(item.link)) {
        const alt = item.link.find((l) => (l as Record<string, string>)['@_href']) as
          | Record<string, string>
          | undefined;
        link = alt?.['@_href'] || '';
      } else if (item.link && typeof item.link === 'object') {
        link = (item.link as Record<string, string>)['@_href'] || '';
      }
      const rawPubDate = item.published;
      const pubDate = rawPubDate ? String(rawPubDate).trim() : null;
      const excerpt = normalizeFeedExcerpt(stripHtmlToText(String(item.summary || item.content || '')));
      if (title && link && isSafeHttpUrl(link)) {
        items.push({ title, link, pubDate, excerpt });
      }
    }
  }

  return items;
}

class HttpStatusError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly retryable = true
  ) {
    super(message);
  }
}

async function fetchPinnedPublicResponse(
  rawUrl: string,
  headers: Record<string, string>
): Promise<Response> {
  const url = new URL(rawUrl);
  const hostname = url.hostname.startsWith('[') && url.hostname.endsWith(']') ? url.hostname.slice(1, -1) : url.hostname;
  const literalFamily = net.isIP(hostname);
  const resolved = literalFamily
    ? [{ address: hostname, family: literalFamily }]
    : await dnsLookup(hostname, { all: true, verbatim: true });

  if (resolved.length === 0 || resolved.some((entry) => !isPublicIpAddress(entry.address))) {
    throw new HttpStatusError(400, 'Blocked source hostname resolving to a non-public IP address.', false);
  }

  // Pin the socket lookup to the exact public address set checked above.
  // This prevents a second DNS resolution from being redirected by DNS rebinding.
  const pinnedAddress = resolved[0];
  const pinnedLookup = (
    _lookupHostname: string,
    options: { all?: boolean } | number,
    callback: (error: NodeJS.ErrnoException | null, address: string | Array<{ address: string; family: number }>, family?: number) => void
  ) => {
    if (typeof options === 'object' && options.all) {
      callback(null, [pinnedAddress]);
    } else {
      callback(null, pinnedAddress.address, pinnedAddress.family);
    }
  };

  return new Promise<Response>((resolve, reject) => {
    const client = url.protocol === 'https:' ? https : http;
    const request = client.request(url, {
      method: 'GET',
      headers: { ...headers, 'Accept-Encoding': 'identity' },
      lookup: pinnedLookup as never,
    }, (response) => {
      const chunks: Buffer[] = [];
      let totalBytes = 0;
      const maxResponseBytes = 5 * 1024 * 1024;

      response.on('data', (chunk: Buffer | string) => {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        totalBytes += buffer.length;
        if (totalBytes > maxResponseBytes) {
          request.destroy(new Error('Source response exceeded the 5 MB collection limit.'));
          return;
        }
        chunks.push(buffer);
      });

      response.on('end', () => {
        const status = response.statusCode || 502;
        if (status < 200 || status > 599) {
          reject(new Error(`Unexpected source response status: ${status}`));
          return;
        }
        const responseHeaders = new Headers();
        for (const [name, value] of Object.entries(response.headers)) {
          if (typeof value === 'string') responseHeaders.set(name, value);
          else if (Array.isArray(value)) {
            for (const part of value) responseHeaders.append(name, part);
          }
        }
        const body = status === 204 || status === 304 ? null : Buffer.concat(chunks);
        resolve(new Response(body, {
          status,
          statusText: response.statusMessage,
          headers: responseHeaders,
        }));
      });

      response.on('error', reject);
      response.on('aborted', () => reject(new Error('Source response was aborted.')));
    });

    request.setTimeout(11000, () => {
      request.destroy(new Error('Source request timed out.'));
    });
    request.on('error', reject);
    request.end();
  });
}

async function fetchPublicResponse(
  initialUrl: string,
  headers: Record<string, string>,
  maxRedirects = 5
): Promise<Response> {
  let currentUrl = initialUrl;
  for (let redirectCount = 0; ; redirectCount++) {
    if (!isSafeHttpUrl(currentUrl)) {
      throw new HttpStatusError(400, 'Blocked unsafe source URL.', false);
    }
    const response = await fetchPinnedPublicResponse(currentUrl, headers);
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    if (redirectCount >= maxRedirects) {
      throw new HttpStatusError(400, 'Source exceeded the safe redirect limit.', false);
    }
    const nextUrl = getSafeRedirectUrl(currentUrl, response.headers.get('location'));
    if (!nextUrl) {
      throw new HttpStatusError(400, 'Blocked unsafe source redirect destination.', false);
    }
    currentUrl = nextUrl;
  }
}

async function fetchWithRetry(
  url: string,
  headers: Record<string, string>,
  maxRetries = 2
): Promise<{ response: Response; retryCount: number }> {
  let lastErr: Error | null = null;
  let retries = 0;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetchPublicResponse(url, headers);

      if (res.ok) {
        return { response: res, retryCount: retries };
      }

      // Do not retry auth/bot blocks or 404s
      if ([401, 403, 404, 406, 410].includes(res.status)) {
        throw new HttpStatusError(res.status, `HTTP ${res.status} (${res.statusText})`);
      }

      lastErr = new HttpStatusError(res.status, `HTTP ${res.status}`);
    } catch (err) {
      if (err instanceof HttpStatusError && (!err.retryable || [401, 403, 404, 406, 410].includes(err.status))) {
        throw err;
      }
      lastErr = err instanceof Error ? err : new Error('Network error');
    }

    if (attempt < maxRetries) {
      retries += 1;
      await new Promise((r) => setTimeout(r, 800 * Math.pow(2, attempt)));
    }
  }

  throw lastErr || new Error('Request failed after retries');
}

async function syncWorldBankEthiopia(): Promise<{
  fetched: number;
  inserted: number;
  duplicates: number;
}> {
  const indicatorsToSync = [
    {
      wbCode: 'NY.GDP.MKTP.KD.ZG',
      kakuCode: 'WB_GDP_GROWTH',
      label: 'Real GDP Growth (Annual %)',
      unit: 'Annual % change',
      category: 'macro',
      sourceUrl: 'https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG?locations=ET',
      format: (v: number) => `${v.toFixed(1)}%`,
    },
    {
      wbCode: 'NY.GDP.MKTP.CD',
      kakuCode: 'WB_GDP_CURRENT_USD',
      label: 'Gross Domestic Product (Current USD)',
      unit: 'USD Billions',
      category: 'macro',
      sourceUrl: 'https://data.worldbank.org/indicator/NY.GDP.MKTP.CD?locations=ET',
      format: (v: number) => `$${(v / 1e9).toFixed(1)}B`,
    },
    {
      wbCode: 'SP.POP.TOTL',
      kakuCode: 'WB_POPULATION',
      label: 'Population',
      unit: 'Millions of residents',
      category: 'macro',
      sourceUrl: 'https://data.worldbank.org/indicator/SP.POP.TOTL?locations=ET',
      format: (v: number) => `${(v / 1e6).toFixed(1)}M`,
    },
    {
      wbCode: 'NE.EXP.GNFS.ZS',
      kakuCode: 'WB_EXPORTS_GDP',
      label: 'Exports of Goods & Services (% of GDP)',
      unit: '% of GDP',
      category: 'trade',
      sourceUrl: 'https://data.worldbank.org/indicator/NE.EXP.GNFS.ZS?locations=ET',
      format: (v: number) => `${v.toFixed(1)}%`,
    },
    {
      wbCode: 'NE.IMP.GNFS.ZS',
      kakuCode: 'WB_IMPORTS_GDP',
      label: 'Imports of Goods & Services (% of GDP)',
      unit: '% of GDP',
      category: 'trade',
      sourceUrl: 'https://data.worldbank.org/indicator/NE.IMP.GNFS.ZS?locations=ET',
      format: (v: number) => `${v.toFixed(1)}%`,
    },
    {
      wbCode: 'NY.GDP.PCAP.CD',
      kakuCode: 'WB_GDP_PER_CAPITA',
      label: 'GDP Per Capita (Current USD)',
      unit: 'USD per person',
      category: 'macro',
      sourceUrl: 'https://data.worldbank.org/indicator/NY.GDP.PCAP.CD?locations=ET',
      format: (v: number) => `$${Math.round(v).toLocaleString('en-US')}`,
    },
    {
      wbCode: 'NV.AGR.TOTL.ZS',
      kakuCode: 'WB_AGRICULTURE_GDP',
      label: 'Agriculture, Forestry & Fishing (% of GDP)',
      unit: '% of GDP',
      category: 'agriculture',
      sourceUrl: 'https://data.worldbank.org/indicator/NV.AGR.TOTL.ZS?locations=ET',
      format: (v: number) => `${v.toFixed(1)}%`,
    },
    {
      wbCode: 'NV.IND.TOTL.ZS',
      kakuCode: 'WB_INDUSTRY_GDP',
      label: 'Industry & Construction (% of GDP)',
      unit: '% of GDP',
      category: 'industry',
      sourceUrl: 'https://data.worldbank.org/indicator/NV.IND.TOTL.ZS?locations=ET',
      format: (v: number) => `${v.toFixed(1)}%`,
    },
    {
      wbCode: 'NV.SRV.TOTL.ZS',
      kakuCode: 'WB_SERVICES_GDP',
      label: 'Services Sector (% of GDP)',
      unit: '% of GDP',
      category: 'services',
      sourceUrl: 'https://data.worldbank.org/indicator/NV.SRV.TOTL.ZS?locations=ET',
      format: (v: number) => `${v.toFixed(1)}%`,
    },
  ];

  let fetched = 0;
  let updated = 0;

  for (const ind of indicatorsToSync) {
    const url = `https://api.worldbank.org/v2/country/ETH/indicator/${ind.wbCode}?format=json&per_page=8`;
    const { response } = await fetchWithRetry(url, {
      'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0',
      Accept: 'application/json',
    });

    const json = (await response.json()) as [
      { lastupdated?: string }?,
      Array<{ value: number | null; date: string; countryiso3code?: string }>?,
    ];
    const lastUpdated = Array.isArray(json) && json[0]?.lastupdated ? json[0].lastupdated : 'unknown';
    const rows = Array.isArray(json) && Array.isArray(json[1]) ? json[1] : [];
    const latest = rows.find((r) => typeof r.value === 'number');
    if (latest && typeof latest.value === 'number') {
      fetched += 1;
      const note = `Historical/latest estimate from World Bank Open Data API (${ind.wbCode}, country=${latest.countryiso3code || 'ETH'}, year=${latest.date}, API release=${lastUpdated}).`;
      await archiveEconomicIndicatorBeforeUpdate(ind.kakuCode);
      await db
        .insert(economicIndicators)
        .values({
          code: ind.kakuCode,
          label: ind.label,
          value: ind.format(latest.value),
          unit: ind.unit,
          reportingPeriod: `${latest.date} Annual`,
          sourceName: 'World Bank Open Data API',
          sourceUrl: ind.sourceUrl,
          sourcePublishedAt: normalizePublicationDate(lastUpdated),
          geographicScope: 'Ethiopia (national)',
          updatedDate: new Date().toISOString().slice(0, 10),
          verificationStatus: 'PUBLISHED',
          dataOrigin: 'live_api',
          category: ind.category,
          notes: note,
        })
        .onConflictDoUpdate({
          target: economicIndicators.code,
          set: {
            value: ind.format(latest.value),
            reportingPeriod: `${latest.date} Annual`,
            sourceName: 'World Bank Open Data API',
            sourceUrl: ind.sourceUrl,
            sourcePublishedAt: normalizePublicationDate(lastUpdated),
            geographicScope: 'Ethiopia (national)',
            updatedDate: new Date().toISOString().slice(0, 10),
            verificationStatus: 'PUBLISHED',
            dataOrigin: 'live_api',
            notes: note,
          },
        });
      updated += 1;
    }
  }

  return { fetched, inserted: updated, duplicates: 0 };
}

async function syncImfDataMapperEthiopia(): Promise<{
  fetched: number;
  inserted: number;
  duplicates: number;
}> {
  const series = [
    {
      imfCode: 'NGDP_RPCH',
      kakuCode: 'IMF_GDP_GROWTH_OUTLOOK',
      label: 'IMF Real GDP Growth Projection',
      unit: 'Annual % change (Forecast)',
      category: 'macro',
    },
    {
      imfCode: 'PCPIPCH',
      kakuCode: 'IMF_CPI_INFLATION',
      label: 'IMF Consumer Price Inflation Projection (CPI)',
      unit: 'Annual average % (Forecast)',
      category: 'monetary',
    },
  ];

  let fetched = 0;
  let updated = 0;

  for (const s of series) {
    const url = `https://www.imf.org/external/datamapper/api/v1/${s.imfCode}/ETH`;
    const { response } = await fetchWithRetry(url, {
      'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0',
      Accept: 'application/json',
    });

    const json = (await response.json()) as {
      values?: Record<string, { ETH?: Record<string, number> }>;
    };
    const ethSeries = json.values?.[s.imfCode]?.ETH;
    if (!ethSeries) continue;

    const currentYear = new Date().getFullYear();
    const years = Object.keys(ethSeries)
      .map(Number)
      .filter((y) => !Number.isNaN(y) && y <= currentYear)
      .sort((a, b) => b - a);

    const latestYear = years[0];
    if (latestYear && typeof ethSeries[String(latestYear)] === 'number') {
      fetched += 1;
      const val = ethSeries[String(latestYear)];
      const prevYear = ethSeries[String(latestYear - 1)];
      const prevNote = typeof prevYear === 'number' ? `; prior year (${latestYear - 1}): ${prevYear.toFixed(1)}%` : '';
      const note = `Official IMF World Economic Outlook forecast/projection series (${s.imfCode}, country=ETH, ${latestYear}=${val.toFixed(1)}%${prevNote}). Not a national statistical agency actual.`;
      await archiveEconomicIndicatorBeforeUpdate(s.kakuCode);
      await db
        .insert(economicIndicators)
        .values({
          code: s.kakuCode,
          label: s.label,
          value: `${val.toFixed(1)}%`,
          unit: s.unit,
          reportingPeriod: `${latestYear} WEO Forecast`,
          sourceName: 'IMF DataMapper API',
          sourceUrl: `https://www.imf.org/external/datamapper/${s.imfCode}/ETH`,
          sourcePublishedAt: null,
          geographicScope: 'Ethiopia (national)',
          updatedDate: new Date().toISOString().slice(0, 10),
          verificationStatus: 'PUBLISHED',
          dataOrigin: 'live_api',
          category: s.category,
          notes: note,
        })
        .onConflictDoUpdate({
          target: economicIndicators.code,
          set: {
            label: s.label,
            value: `${val.toFixed(1)}%`,
            unit: s.unit,
            reportingPeriod: `${latestYear} WEO Forecast`,
            sourceName: 'IMF DataMapper API',
            sourceUrl: `https://www.imf.org/external/datamapper/${s.imfCode}/ETH`,
            sourcePublishedAt: null,
            geographicScope: 'Ethiopia (national)',
            updatedDate: new Date().toISOString().slice(0, 10),
            verificationStatus: 'PUBLISHED',
            dataOrigin: 'live_api',
            notes: note,
          },
        });
      updated += 1;
    }
  }

  return { fetched, inserted: updated, duplicates: 0 };
}

async function syncWikipediaResearch(source: typeof sources.$inferSelect, jobId: number) {
  const topics: Array<{ domain: string; query: string }> = [
    { domain: 'discovery', query: 'Ethiopia history culture archaeology geography language' },
    { domain: 'tourism', query: 'Ethiopia tourism heritage sites destinations national parks' },
    { domain: 'living', query: 'Ethiopia employment labour market livelihoods cost of living' },
  ];
  type WikipediaSearchItem = {
    pageid: number;
    title?: string;
    snippet?: string;
    timestamp?: string;
  };
  type WikipediaSearchResponse = {
    query?: { search?: WikipediaSearchItem[] };
  };

  let fetched = 0;
  let inserted = 0;
  let duplicates = 0;
  let retryCount = 0;
  const seen = new Set<string>();

  for (const topic of topics) {
    const params = new URLSearchParams({
      action: 'query',
      list: 'search',
      srsearch: topic.query,
      format: 'json',
      utf8: '1',
      srlimit: '20',
      srprop: 'snippet|timestamp',
    });
    const url = `https://en.wikipedia.org/w/api.php?${params.toString()}`;
    let items: WikipediaSearchItem[] = [];
    try {
      const { response, retryCount: retries } = await fetchWithRetry(url, {
        'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0 (https://kaku-ethiopia.pages.dev; source discovery)',
        Accept: 'application/json',
      });
      retryCount += retries;
      const payload = (await response.json()) as WikipediaSearchResponse;
      items = payload.query?.search || [];
    } catch (error) {
      console.warn(`Wikipedia discovery failed for ${topic.domain}:`, error);
      continue;
    }
    fetched += items.length;

    for (const item of items.slice(0, 6)) {
      const title = sanitizeUntrustedText(item.title || '', 240);
      const excerpt = sanitizeUntrustedText(stripHtmlToText(item.snippet || ''), 650);
      if (!title || !item.pageid) continue;
      if (!/ethiopia|ethiopian|addis ababa|oromia|amhara|tigray|gondar|sidama|hawassa|lalibela|simien/i.test(`${title} ${excerpt}`)) {
        continue;
      }

      const sourceUrl = `https://en.wikipedia.org/?curid=${item.pageid}`;
      const hash = sha256(`${title}|${sourceUrl}`);
      if (seen.has(hash)) continue;
      seen.add(hash);

      const existing = await db
        .select({ id: knowledgeRecords.id })
        .from(knowledgeRecords)
        .where(eq(knowledgeRecords.contentHash, hash))
        .limit(1);
      if (existing.length > 0) {
        duplicates += 1;
        continue;
      }

      const classified = await aiProvider.classifyCollectedItem(
        title,
        excerpt || `Wikipedia search result for the Ethiopia ${topic.domain} research topic.`,
        'Wikipedia contributors'
      );
      const selectedDomain =
        classified.domain === 'news' ? topic.domain : classified.domain;
      const summary = excerpt
        ? `${excerpt} Community-edited encyclopedia lead; inspect the cited references before relying on any claim.`
        : `Community-edited encyclopedia lead for ${topic.domain} in Ethiopia. Inspect the cited references before relying on any claim.`;
      const classification = 'encyclopedic_discovery_candidate';
      const implStatus = deriveImplementationStatus({
        recordType: 'analysis',
        verificationStatus: 'UNVERIFIED',
        title,
        summary,
      });

      const [createdRec] = await db
        .insert(knowledgeRecords)
        .values({
          slug: `${slugify(title) || 'wikipedia-research'}-${hash.slice(0, 8)}`,
          title,
          summary,
          content: `${summary}\\n\\nSource: Wikipedia contributors. This is a secondary research lead, not a primary authority or verified fact.`,
          domain: selectedDomain,
          recordType: 'analysis',
          verificationStatus: 'UNVERIFIED',
          reviewStatus: 'pending_review',
          dataOrigin: 'live_collected',
          isSeedData: false,
          language: 'en',
          region: 'Ethiopia',
          geographicCoverage: 'Ethiopia',
          issuingInstitution: 'Wikipedia contributors',
          evidenceClassification: classification,
          implementationStatus: implStatus,
          sourceReliabilityScore: null,
          sourceId: source.id,
          sourceName: 'Wikipedia contributors',
          sourceUrl,
          contentHash: hash,
          publishedAt: 'unknown',
          eventDate: null,
          versionNumber: 1,
          entities: classified.entities,
          metadata: {
            collectedByJobId: jobId,
            pageId: item.pageid,
            searchTopic: topic.domain,
            lastRevisionAt: item.timestamp || null,
            dateSemantics: 'last_revision_is_not_publication_date',
            sourceType: 'community_encyclopedia_research_lead',
          },
        })
        .onConflictDoNothing({ target: knowledgeRecords.slug })
        .returning({
          id: knowledgeRecords.id,
          title: knowledgeRecords.title,
          summary: knowledgeRecords.summary,
          content: knowledgeRecords.content,
          verificationStatus: knowledgeRecords.verificationStatus,
          evidenceClassification: knowledgeRecords.evidenceClassification,
          implementationStatus: knowledgeRecords.implementationStatus,
          publishedAt: knowledgeRecords.publishedAt,
          eventDate: knowledgeRecords.eventDate,
          sourceUrl: knowledgeRecords.sourceUrl,
        });
      if (createdRec) {
        await db.insert(knowledgeRecordVersions).values({
          knowledgeRecordId: createdRec.id,
          versionNumber: 1,
          title: createdRec.title,
          summary: createdRec.summary,
          content: createdRec.content,
          verificationStatus: createdRec.verificationStatus,
          evidenceClassification: createdRec.evidenceClassification,
          implementationStatus: createdRec.implementationStatus,
          publishedAt: createdRec.publishedAt,
          eventDate: createdRec.eventDate,
          changeType: 'initial_capture',
          changeReason: 'Initial Wikipedia secondary research-lead capture.',
          changedBy: 'kaku_collector',
          sourceUrl: createdRec.sourceUrl,
        }).catch(() => {});
        inserted += 1;
      }
    }
  }

  return { fetched, inserted, duplicates, retryCount };
}

async function syncCrossrefResearch(source: typeof sources.$inferSelect, jobId: number) {
  const topics: Array<{ domain: string; query: string }> = [
    { domain: 'discovery', query: 'Ethiopia history culture heritage archaeology language' },
    { domain: 'tourism', query: 'Ethiopia tourism heritage destinations conservation' },
    { domain: 'economy', query: 'Ethiopia macroeconomic growth inflation trade' },
    { domain: 'business', query: 'Ethiopia small business entrepreneurship trade' },
    { domain: 'investment', query: 'Ethiopia foreign direct investment industrial development' },
    { domain: 'education', query: 'Ethiopia education university TVET skills' },
    { domain: 'health', query: 'Ethiopia public health epidemiology health system' },
    { domain: 'living', query: 'Ethiopia employment labour migration livelihoods' },
    { domain: 'news', query: 'Ethiopia policy development social change' },
    { domain: 'infrastructure', query: 'Ethiopia infrastructure transport energy water' },
    { domain: 'government', query: 'Ethiopia governance public policy law regulation' },
    { domain: 'agriculture', query: 'Ethiopia agriculture crop livestock coffee' },
  ];

  type CrossrefWork = {
    title?: string[];
    abstract?: string;
    URL?: string;
    DOI?: string;
    publisher?: string;
    'container-title'?: string[];
    created?: { 'date-parts'?: number[][] };
    published?: { 'date-parts'?: number[][] };
    'published-print'?: { 'date-parts'?: number[][] };
    'published-online'?: { 'date-parts'?: number[][] };
    issued?: { 'date-parts'?: number[][] };
  };

  let fetched = 0;
  let inserted = 0;
  let duplicates = 0;
  let retryCount = 0;
  const seen = new Set<string>();

  for (const topic of topics) {
    const url = `https://api.crossref.org/works?query=${encodeURIComponent(topic.query)}&rows=15&select=title,abstract,URL,DOI,publisher,container-title,created,published,published-print,published-online,issued`;
    let items: CrossrefWork[] = [];
    try {
      const { response, retryCount: retries } = await fetchWithRetry(url, {
        'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0 (mailto:research@kaku-ethiopia.org)',
        Accept: 'application/json',
      });
      retryCount += retries;
      const json = (await response.json()) as { message?: { items?: CrossrefWork[] } };
      items = json.message?.items || [];
    } catch (error) {
      console.warn(`Crossref topic discovery failed for ${topic.domain}:`, error);
      continue;
    }
    fetched += items.length;

    for (const work of items.slice(0, 4)) {
      const title = sanitizeUntrustedText(work.title?.[0] || '', 260);
      const abstract = stripHtmlToText(work.abstract || '');
      const link = work.URL || (work.DOI ? `https://doi.org/${work.DOI}` : '');
      if (!title || !link || !isSafeHttpUrl(link)) continue;

      const hash = sha256(`${title}|${link}`);
      if (seen.has(hash)) continue;
      seen.add(hash);

      const existing = await db
        .select({ id: knowledgeRecords.id })
        .from(knowledgeRecords)
        .where(eq(knowledgeRecords.contentHash, hash))
        .limit(1);
      if (existing.length > 0) {
        duplicates += 1;
        continue;
      }

      const publicationParts =
        work['published-online']?.['date-parts'] ||
        work['published-print']?.['date-parts'] ||
        work.published?.['date-parts'] ||
        work.issued?.['date-parts'];
      const pubDate = normalizeCrossrefDateParts(publicationParts);
      const publicationYear = publicationParts?.[0]?.[0] || null;
      const journal = sanitizeUntrustedText(work['container-title']?.[0] || work.publisher || 'Crossref', 140);
      const searchableText = `${title} ${abstract}`;
      const looksEthiopiaPaper =
        /ethiopia|ethiopian|addis ababa|oromia|amhara|tigray|gondar|sidama|hawassa|abay|gerd|lalibela/i.test(searchableText);
      if (!looksEthiopiaPaper) continue;

      const classified = await aiProvider.classifyCollectedItem(
        title,
        abstract || `Research publication indexed for the Ethiopia topic “${topic.query}”.`,
        journal
      );
      if (!classified.isEthiopiaRelevant && !looksEthiopiaPaper) continue;

      const classification = deriveEvidenceClassification({
        recordType: 'analysis',
        sourceCategory: source.category,
        verificationStatus: 'UNVERIFIED',
      });
      const implStatus = deriveImplementationStatus({
        recordType: 'analysis',
        verificationStatus: 'UNVERIFIED',
        title,
        summary: classified.evidenceSummary || journal,
      });
      const selectedDomain =
        classified.domain === 'discovery' || classified.domain === 'news'
          ? topic.domain
          : classified.domain;
      const summary = classified.evidenceSummary ||
        `Scholarly discovery candidate indexed by Crossref for ${topic.domain}. The original publication requires editorial inspection.`;

      const [createdRec] = await db
        .insert(knowledgeRecords)
        .values({
          slug: `${slugify(title) || 'research'}-${hash.slice(0, 8)}`,
          title,
          summary,
          content: `${abstract ? `${abstract}\\n\\n` : ''}Indexed via Crossref scholarly metadata (${journal}). Original publication link: ${link}`,
          domain: selectedDomain,
          recordType: 'analysis',
          verificationStatus: 'UNVERIFIED',
          reviewStatus: 'pending_review',
          dataOrigin: 'live_collected',
          isSeedData: false,
          language: 'en',
          region: classified.entities.locations[0] || null,
          geographicCoverage: normalizeGeographicScope(classified.entities.locations),
          issuingInstitution: typeof work.publisher === 'string' && work.publisher.trim() ? work.publisher : null,
          evidenceClassification: classification,
          implementationStatus: implStatus,
          sourceReliabilityScore: null,
          sourceId: source.id,
          sourceName: typeof work.publisher === 'string' && work.publisher.trim() ? work.publisher : journal,
          sourceUrl: link,
          contentHash: hash,
          publishedAt: pubDate || 'unknown',
          eventDate: pubDate,
          versionNumber: 1,
          entities: classified.entities,
          metadata: {
            collectedByJobId: jobId,
            doi: work.DOI,
            searchTopic: topic.domain,
            publicationYear,
            publicationDateStatus: pubDate ? 'publisher_provided_full_date' : 'year_or_date_missing',
          },
        })
        .onConflictDoNothing({ target: knowledgeRecords.slug })
        .returning({
          id: knowledgeRecords.id,
          title: knowledgeRecords.title,
          summary: knowledgeRecords.summary,
          content: knowledgeRecords.content,
          domain: knowledgeRecords.domain,
          region: knowledgeRecords.region,
          sourceId: knowledgeRecords.sourceId,
          verificationStatus: knowledgeRecords.verificationStatus,
          evidenceClassification: knowledgeRecords.evidenceClassification,
          implementationStatus: knowledgeRecords.implementationStatus,
          publishedAt: knowledgeRecords.publishedAt,
          eventDate: knowledgeRecords.eventDate,
          sourceUrl: knowledgeRecords.sourceUrl,
        });
      if (createdRec) {
        await db.insert(knowledgeRecordVersions).values({
          knowledgeRecordId: createdRec.id,
          versionNumber: 1,
          title: createdRec.title,
          summary: createdRec.summary,
          content: createdRec.content,
          verificationStatus: createdRec.verificationStatus,
          evidenceClassification: createdRec.evidenceClassification,
          implementationStatus: createdRec.implementationStatus,
          publishedAt: createdRec.publishedAt,
          eventDate: createdRec.eventDate,
          changeType: 'initial_capture',
          changeReason: 'Initial live scholarly capture via Crossref.',
          changedBy: 'kaku_collector',
          sourceUrl: createdRec.sourceUrl,
        }).catch(() => {});
        await linkRecordToEntities(createdRec).catch(() => 0);
        inserted += 1;
      }
    }
  }

  return { fetched, inserted, duplicates, retryCount };
}

async function syncPublicHtmlHeadlines(
  source: typeof sources.$inferSelect,
  jobId: number
): Promise<{ fetched: number; inserted: number; duplicates: number; retryCount: number }> {
  const { response, retryCount } = await fetchWithRetry(source.feedUrl, {
    'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0',
    Accept: 'text/html, */*',
  });
  const html = await response.text();
  const $ = cheerio.load(html);

  const candidates: Array<{ title: string; link: string }> = [];
  const seenLinks = new Set<string>();

  $('a[href]').each((_i, el) => {
    const href = ($(el).attr('href') || '').trim();
    const rawText = sanitizeUntrustedText($(el).text(), 220);
    if (!href || rawText.length < 24) return;

    let absUrl = '';
    try {
      absUrl = new URL(href, source.feedUrl).toString();
    } catch {
      return;
    }

    if (!isSafeHttpUrl(absUrl) || seenLinks.has(absUrl)) return;

    const isEnaArticle = source.domain === 'www.ena.et' && absUrl.includes('/web/eng/w/');
    const isUndpArticle =
      source.domain === 'www.undp.org' &&
      absUrl.includes('/ethiopia/') &&
      (absUrl.includes('/news') || absUrl.includes('/press-releases') || absUrl.includes('/publications') || absUrl.includes('/stories'));

    if (isEnaArticle || isUndpArticle) {
      seenLinks.add(absUrl);
      candidates.push({ title: rawText, link: absUrl });
    }
  });

  let inserted = 0;
  let duplicates = 0;

  for (const item of candidates.slice(0, 6)) {
    const hash = sha256(`${item.title}|${item.link}`);
    const existing = await db
      .select({ id: knowledgeRecords.id })
      .from(knowledgeRecords)
      .where(eq(knowledgeRecords.contentHash, hash))
      .limit(1);

    if (existing.length > 0) {
      duplicates += 1;
      continue;
    }

    const classified = await aiProvider.classifyCollectedItem(item.title, item.title, source.publisher);
    const recType = source.category === 'official_ethiopian' ? 'official_announcement' : 'news';
    // Headline-only HTML extraction is a discovery lead, not claim-level verification.
    const verStatus = 'UNVERIFIED';
    // The HTML extractor captures headlines and links only; it does not establish publication date.
    const pubDate = null;
    const classification = deriveEvidenceClassification({
      recordType: recType,
      sourceCategory: source.category,
      verificationStatus: verStatus,
    });
    const implStatus = deriveImplementationStatus({
      recordType: recType,
      verificationStatus: verStatus,
      title: item.title,
      summary: classified.evidenceSummary || item.title,
    });

    const [createdRec] = await db
      .insert(knowledgeRecords)
      .values({
        slug: `${slugify(item.title) || 'ethiopia-brief'}-${hash.slice(0, 8)}`,
        title: item.title,
        summary: item.title,
        content: `Headline-only discovery reference from ${source.publisher}. KAKU collected the headline and link only; no article text or underlying claims were independently checked. Consult the original publisher: ${item.link}`,
        domain: classified.domain,
        recordType: recType,
        verificationStatus: verStatus,
        reviewStatus: 'pending_review',
        dataOrigin: 'live_collected',
        isSeedData: false,
        language: source.language || 'en',
        region: classified.entities.locations[0] || null,
        geographicCoverage: normalizeGeographicScope(classified.entities.locations),
        issuingInstitution: source.publisher,
        evidenceClassification: classification,
        implementationStatus: implStatus,
        sourceReliabilityScore: null,
        sourceId: source.id,
        sourceName: source.publisher,
        sourceUrl: item.link,
        contentHash: hash,
        publishedAt: pubDate || 'unknown',
        eventDate: pubDate,
        versionNumber: 1,
        entities: classified.entities,
        metadata: { collectedByJobId: jobId, collectionMethod: 'html_headlines', sourceCategory: source.category, publicationDateStatus: 'missing' },
      })
      .onConflictDoNothing({ target: knowledgeRecords.slug })
      .returning({ id: knowledgeRecords.id, title: knowledgeRecords.title, summary: knowledgeRecords.summary, content: knowledgeRecords.content, domain: knowledgeRecords.domain, region: knowledgeRecords.region, sourceId: knowledgeRecords.sourceId, verificationStatus: knowledgeRecords.verificationStatus, evidenceClassification: knowledgeRecords.evidenceClassification, implementationStatus: knowledgeRecords.implementationStatus, publishedAt: knowledgeRecords.publishedAt, eventDate: knowledgeRecords.eventDate, sourceUrl: knowledgeRecords.sourceUrl });
    if (createdRec) {
      await db.insert(knowledgeRecordVersions).values({
        knowledgeRecordId: createdRec.id,
        versionNumber: 1,
        title: createdRec.title,
        summary: createdRec.summary,
        content: createdRec.content,
        verificationStatus: createdRec.verificationStatus,
        evidenceClassification: createdRec.evidenceClassification,
        implementationStatus: createdRec.implementationStatus,
        publishedAt: createdRec.publishedAt,
        eventDate: createdRec.eventDate,
        changeType: 'initial_capture',
        changeReason: 'Initial live public headline capture.',
        changedBy: 'kaku_collector',
        sourceUrl: createdRec.sourceUrl,
      }).catch(() => {});
      await linkRecordToEntities(createdRec).catch(() => 0);
      inserted += 1;
    }
  }

  return { fetched: candidates.length, inserted, duplicates, retryCount };
}

const runningSourceIds = new Set<number>();

export async function runSourceCollection(
  sourceId: number,
  jobType: 'scheduled_sync' | 'manual_sync' | 'cron_sync' = 'manual_sync'
) {
  if (runningSourceIds.has(sourceId)) {
    throw new Error(`Collection already in progress for source ${sourceId}.`);
  }
  runningSourceIds.add(sourceId);

  try {
    const [sourceRecord] = await db.select().from(sources).where(eq(sources.id, sourceId)).limit(1);
    if (!sourceRecord) {
      throw new Error(`Source ${sourceId} not found.`);
    }
    const source = {
      ...sourceRecord,
      feedUrl: normalizeCollectionFeedUrl(sourceRecord.feedUrl, sourceRecord.domain),
    };

    if (!isSafeHttpUrl(source.feedUrl)) {
      throw new Error('Blocked unsafe source URL.');
    }

    const [job] = await db
      .insert(ingestionJobs)
      .values({
        sourceId: source.id,
        jobType,
        status: 'running',
        retryCount: 0,
        itemsFetched: 0,
        itemsInserted: 0,
        duplicatesSkipped: 0,
      })
      .returning();

    const nextRunAt = new Date(Date.now() + source.collectionFrequencyMinutes * 60 * 1000);

  try {
    let fetched = 0;
    let inserted = 0;
    let duplicates = 0;
    let retryCount = 0;
    let extractionConfigured = true;

    if (source.domain === 'api.worldbank.org') {
      const stats = await syncWorldBankEthiopia();
      fetched = stats.fetched;
      inserted = stats.inserted;
      duplicates = stats.duplicates;
    } else if (source.domain === 'www.imf.org') {
      const stats = await syncImfDataMapperEthiopia();
      fetched = stats.fetched;
      inserted = stats.inserted;
      duplicates = stats.duplicates;
    } else if (source.domain === 'api.crossref.org') {
      const stats = await syncCrossrefResearch(source, job.id);
      fetched = stats.fetched;
      inserted = stats.inserted;
      duplicates = stats.duplicates;
      retryCount = stats.retryCount;
    } else if (source.domain === 'en.wikipedia.org') {
      const stats = await syncWikipediaResearch(source, job.id);
      fetched = stats.fetched;
      inserted = stats.inserted;
      duplicates = stats.duplicates;
      retryCount = stats.retryCount;
    } else if (source.sourceType === 'web_public') {
      const stats = await syncPublicHtmlHeadlines(source, job.id);
      fetched = stats.fetched;
      inserted = stats.inserted;
      duplicates = stats.duplicates;
      retryCount = stats.retryCount;
    } else if (source.sourceType === 'rss') {
      const { response, retryCount: rc } = await fetchWithRetry(source.feedUrl, {
        'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0 (+research)',
        Accept: 'application/rss+xml, application/xml, text/xml, */*',
      });
      retryCount = rc;
      const xml = await response.text();
      const feedItems = extractRssItems(xml);
      fetched = feedItems.length;

      for (const item of feedItems.slice(0, 12)) {
        const isEthiopianPublisher =
          source.country.toLowerCase() === 'ethiopia' || source.domain === 'allafrica.com';
        const looksEthiopian =
          isEthiopianPublisher ||
          /ethiopia|addis ababa|oromia|amhara|tigray|sidama|birr|gerd|ethiopian/i.test(
            `${item.title} ${item.excerpt}`
          );

        if (!looksEthiopian) continue;

        const contentHash = sha256(`${item.title}|${item.link}`);
        const existing = await db
          .select({ id: knowledgeRecords.id })
          .from(knowledgeRecords)
          .where(eq(knowledgeRecords.contentHash, contentHash))
          .limit(1);

        if (existing.length > 0) {
          duplicates += 1;
          continue;
        }

        const usableExcerpt = normalizeFeedExcerpt(item.excerpt);
        const hasUsableExcerpt = usableExcerpt.length > 0;
        const recordVerificationStatus = 'UNVERIFIED';
        const classified = await aiProvider.classifyCollectedItem(
          item.title,
          usableExcerpt,
          source.publisher
        );
        if (!classified.isEthiopiaRelevant && !isEthiopianPublisher) continue;

        const parsedDate = normalizePublicationDate(item.pubDate);

        const rssRecType =
          source.category === 'official_ethiopian'
            ? 'official_announcement'
            : classified.recordType;
        const rssClassification = deriveEvidenceClassification({
          recordType: rssRecType,
          sourceCategory: source.category,
          verificationStatus: recordVerificationStatus,
        });
        const rssImplStatus = deriveImplementationStatus({
          recordType: rssRecType,
          verificationStatus: recordVerificationStatus,
          title: item.title,
          summary: hasUsableExcerpt ? (classified.evidenceSummary || usableExcerpt) : item.title,
        });

        const [createdRec] = await db
          .insert(knowledgeRecords)
          .values({
            slug: `${slugify(item.title) || 'ethiopia-update'}-${contentHash.slice(0, 8)}`,
            title: item.title,
            summary: hasUsableExcerpt ? (classified.evidenceSummary || usableExcerpt) : item.title,
            content: hasUsableExcerpt
              ? `${classified.evidenceSummary || usableExcerpt}\n\nSource-reported excerpt from ${source.publisher}. Full article: ${item.link}`
              : `Headline-only discovery reference. The publisher feed supplied no usable article excerpt, so KAKU has not established the underlying claims. Consult the original publisher before relying on this item: ${item.link}`,
            domain: classified.domain,
            recordType: rssRecType,
            verificationStatus: recordVerificationStatus,
            reviewStatus: 'pending_review',
            dataOrigin: 'live_collected',
            isSeedData: false,
            language: source.language || 'en',
            region: classified.entities.locations[0] || null,
            geographicCoverage: normalizeGeographicScope(classified.entities.locations),
            issuingInstitution: source.publisher,
            evidenceClassification: rssClassification,
            implementationStatus: rssImplStatus,
            sourceReliabilityScore: null,
            sourceId: source.id,
            sourceName: source.publisher,
            sourceUrl: item.link,
            contentHash,
            publishedAt: parsedDate || 'unknown',
            eventDate: parsedDate,
            versionNumber: 1,
            entities: classified.entities,
            metadata: {
              collectedByJobId: job.id,
              sourceCategory: source.category,
              publicationDateStatus: parsedDate ? 'publisher_provided' : 'missing',
              excerptStatus: hasUsableExcerpt ? 'usable_publisher_excerpt' : 'headline_only_no_usable_excerpt',
              claimVerification: 'not_independently_verified',
            },
          })
          .onConflictDoNothing({ target: knowledgeRecords.slug })
          .returning({ id: knowledgeRecords.id, title: knowledgeRecords.title, summary: knowledgeRecords.summary, content: knowledgeRecords.content, domain: knowledgeRecords.domain, region: knowledgeRecords.region, sourceId: knowledgeRecords.sourceId, verificationStatus: knowledgeRecords.verificationStatus, evidenceClassification: knowledgeRecords.evidenceClassification, implementationStatus: knowledgeRecords.implementationStatus, publishedAt: knowledgeRecords.publishedAt, eventDate: knowledgeRecords.eventDate, sourceUrl: knowledgeRecords.sourceUrl });
        if (createdRec) {
          await db.insert(knowledgeRecordVersions).values({
            knowledgeRecordId: createdRec.id,
            versionNumber: 1,
            title: createdRec.title,
            summary: createdRec.summary,
            content: createdRec.content,
            verificationStatus: createdRec.verificationStatus,
            evidenceClassification: createdRec.evidenceClassification,
            implementationStatus: createdRec.implementationStatus,
            publishedAt: createdRec.publishedAt,
            eventDate: createdRec.eventDate,
            changeType: 'initial_capture',
            changeReason: 'Initial live RSS collection capture.',
            changedBy: 'kaku_collector',
            sourceUrl: createdRec.sourceUrl,
          }).catch(() => {});
          await linkRecordToEntities(createdRec).catch(() => 0);
          inserted += 1;
        }
      }
    } else {
      // This branch is a connectivity probe only. Do not count it as fetched
      // content or claim that an ingestion adapter is collecting records.
      extractionConfigured = false;
      const { response, retryCount: rc } = await fetchWithRetry(source.feedUrl, {
        'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0',
      });
      retryCount = rc;
      await response.text();
      fetched = 0;
    }

    await db
      .update(sources)
      .set({
        healthStatus: sourceHealthAfterRun(extractionConfigured),
        consecutiveFailures: 0,
        totalRecordsCollected: source.totalRecordsCollected + inserted,
        lastSuccessfulCollection: extractionConfigured ? new Date() : null,
        nextRunAt,
        lastError: extractionConfigured
          ? null
          : 'Reachability check only; no structured extractor is configured.',
      })
      .where(eq(sources.id, source.id));

    const [completedJob] = await db
      .update(ingestionJobs)
      .set({
        status: 'completed',
        retryCount,
        itemsFetched: fetched,
        itemsInserted: inserted,
        duplicatesSkipped: duplicates,
        completedAt: new Date(),
        details: {
          domain: source.domain,
          collectionMode: extractionConfigured ? 'parsed' : 'reachability_check_only',
          nextRunAt: nextRunAt.toISOString(),
        },
      })
      .where(eq(ingestionJobs.id, job.id))
      .returning();

    return completedJob;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown collection error';
    const isPermissionOrBotBlock =
      error instanceof HttpStatusError && [401, 403, 406, 410].includes(error.status);

    const healthStatus = isPermissionOrBotBlock
      ? 'awaiting_credentials'
      : 'temporarily_failing';

    await db
      .update(sources)
      .set({
        healthStatus,
        consecutiveFailures: source.consecutiveFailures + 1,
        lastFailureAt: new Date(),
        nextRunAt,
        lastError: message.slice(0, 500),
      })
      .where(eq(sources.id, source.id));

    const [failedJob] = await db
      .update(ingestionJobs)
      .set({
        status: 'failed',
        errorMessage: message.slice(0, 1000),
        completedAt: new Date(),
      })
      .where(eq(ingestionJobs.id, job.id))
      .returning();

    return failedJob;
  }
  } finally {
    runningSourceIds.delete(sourceId);
  }
}

export async function runDueSources(
  jobType: 'scheduled_sync' | 'manual_sync' | 'cron_sync' = 'scheduled_sync'
) {
  const now = new Date();
  const dueSources = await db
    .select()
    .from(sources)
    .where(
      and(
        eq(sources.isActive, true),
        or(isNull(sources.nextRunAt), lte(sources.nextRunAt, now))
      )
    );

  const jobs = [];
  for (const src of dueSources) {
    const job = await runSourceCollection(src.id, jobType);
    jobs.push(job);
  }
  return jobs;
}

let schedulerTimer: NodeJS.Timeout | null = null;
let schedulerRunning = false;

export function startAutonomousScheduler(): void {
  if (schedulerTimer) return;

  const tick = async () => {
    if (schedulerRunning) return;
    schedulerRunning = true;
    try {
      // Mark any stale 'running' jobs older than 15 minutes as failed after unexpected restart
      await db
        .update(ingestionJobs)
        .set({
          status: 'failed',
          errorMessage: 'Job interrupted by server restart or timeout.',
          completedAt: new Date(),
        })
        .where(
          and(
            eq(ingestionJobs.status, 'running'),
            lte(ingestionJobs.startedAt, new Date(Date.now() - 15 * 60 * 1000))
          )
        );
      await runDueSources('scheduled_sync');
    } catch (error) {
      console.error('Autonomous scheduler cycle error:', error);
    } finally {
      schedulerRunning = false;
    }
  };

  // Run initial check 8 seconds after startup so due jobs execute across restarts, then every 5 minutes
  setTimeout(tick, 8000).unref();
  schedulerTimer = setInterval(tick, 5 * 60 * 1000);
  schedulerTimer.unref();
}

export async function getSystemStatsSummary() {
  const result = await db.execute(sql`
    SELECT
      COUNT(*)::int AS total_records,
      COUNT(*) FILTER (WHERE data_origin = 'live_collected')::int AS live_records,
      COUNT(*) FILTER (WHERE is_seed_data = true)::int AS seed_records,
      COUNT(*) FILTER (WHERE verification_status = 'VERIFIED')::int AS verified_records,
      COUNT(*) FILTER (WHERE verification_status = 'DISPUTED')::int AS disputed_records
    FROM knowledge_records
  `);

  return result.rows[0] || {};
}
