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
  ingestionJobs,
  knowledgeRecords,
  knowledgeRecordVersions,
  sources,
} from '../db/schema.ts';
import { getSafeRedirectUrl, isPublicIpAddress, isSafeHttpUrl, sanitizeUntrustedText, sha256, slugify } from '../lib/security.ts';
import { aiProvider } from './aiProvider.ts';
import { linkRecordToEntities } from './knowledgeGraph.ts';
import { deriveEvidenceClassification, deriveImplementationStatus } from './nationalMemory.ts';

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
  imageUrl: string | null;
}

export function normalizePublicationDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime()) || parsed.getTime() > Date.now()) return null;
  return parsed.toISOString().slice(0, 10);
}

/** Read publisher-supplied publication metadata; never substitute crawl/update time. */
export function extractPublisherPublicationDate(html: string): string | null {
  const $ = cheerio.load(html || '');
  const candidates = [
    $('meta[property="article:published_time"]').attr('content'),
    $('meta[name="article:published_time"]').attr('content'),
    $('meta[itemprop="datePublished"]').attr('content'),
    $('[itemprop="datePublished"]').attr('datetime'),
    $('time[datetime]').first().attr('datetime'),
  ];
  for (const candidate of candidates) {
    const normalized = normalizePublicationDate(candidate);
    if (normalized) return normalized;
  }
  return null;
}

export function normalizeCrossrefDateParts(dateParts: number[][] | undefined): string | null {
  const parts = dateParts?.[0];
  if (!parts || parts.length < 1) return null;
  const [year, month = 1, day = 1] = parts;
  if (
    !Number.isInteger(year) || year < 1000 ||
    !Number.isInteger(month) || month < 1 || month > 12 ||
    !Number.isInteger(day) || day < 1 || day > 31
  ) return null;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day ||
    parsed.getTime() > Date.now()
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

/** Normalize a publisher headline without treating a card's teaser text as its title. */
export function normalizeHeadlineTitle(value: string): string {
  let title = sanitizeUntrustedText(value, 500).replace(/\\s+/g, ' ').trim();
  title = title.replace(/^(publication|news|story|press release)\\s*[:|–—-]\\s*/i, '');
  title = title.replace(/^publication\\s+(?=[A-Z])/i, '');
  // Some publisher cards repeat the same headline in nested accessibility text.
  for (let split = Math.min(Math.floor(title.length / 2), 220); split > 20; split--) {
    const left = title.slice(0, split).trim();
    const right = title.slice(split).trim();
    if (
      left.length >= 24 &&
      right.length >= 12 &&
      right.toLowerCase().startsWith(left.toLowerCase()) &&
      (right.length === left.length || /[\\s:|–—-]/.test(right.charAt(left.length)))
    ) {
      title = left;
      break;
    }
  }
  return title.slice(0, 220).trim();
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
      const enclosure = item.enclosure && typeof item.enclosure === 'object'
        ? (item.enclosure as Record<string, unknown>)['@_url']
        : null;
      const mediaContent = item['media:content'] && typeof item['media:content'] === 'object'
        ? (item['media:content'] as Record<string, unknown>)['@_url']
        : null;
      const mediaThumbnail = item['media:thumbnail'] && typeof item['media:thumbnail'] === 'object'
        ? (item['media:thumbnail'] as Record<string, unknown>)['@_url']
        : null;
      const candidateImage = String(enclosure || mediaContent || mediaThumbnail || '');
      const imageUrl = candidateImage.startsWith('https://') && isSafeHttpUrl(candidateImage) ? candidateImage : null;
      if (title && link && isSafeHttpUrl(link)) {
        items.push({ title, link, pubDate, excerpt, imageUrl });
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
      const atomLinks = Array.isArray(item.link) ? item.link : [item.link];
      const imageLink = atomLinks.find((entry) => {
        const value = entry as Record<string, string>;
        return value?.['@_rel'] === 'enclosure' && /^image\//i.test(value?.['@_type'] || '');
      }) as Record<string, string> | undefined;
      const candidateImage = imageLink?.['@_href'] || '';
      const imageUrl = candidateImage.startsWith('https://') && isSafeHttpUrl(candidateImage) ? candidateImage : null;
      if (title && link && isSafeHttpUrl(link)) {
        items.push({ title, link, pubDate, excerpt, imageUrl });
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
          updatedDate: new Date().toISOString().slice(0, 10),
          verificationStatus: 'VERIFIED',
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
            updatedDate: new Date().toISOString().slice(0, 10),
            verificationStatus: 'VERIFIED',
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

async function syncCrossrefResearch(source: typeof sources.$inferSelect, jobId: number) {
  const { response, retryCount } = await fetchWithRetry(source.feedUrl, {
    'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0 (mailto:research@kaku-ethiopia.org)',
    Accept: 'application/json',
  });
  const json = (await response.json()) as {
    message?: {
      items?: Array<{
        title?: string[];
        URL?: string;
        DOI?: string;
        publisher?: string;
        'container-title'?: string[];
        created?: { 'date-parts'?: number[][] };
        published?: { 'date-parts'?: number[][] };
        'published-print'?: { 'date-parts'?: number[][] };
        'published-online'?: { 'date-parts'?: number[][] };
        issued?: { 'date-parts'?: number[][] };
      }>;
    };
  };

  const items = json.message?.items || [];
  let inserted = 0;
  let duplicates = 0;

  for (const work of items.slice(0, 6)) {
    const title = sanitizeUntrustedText(work.title?.[0] || '', 260);
    const link = work.URL || (work.DOI ? `https://doi.org/${work.DOI}` : '');
    if (!title || !link || !isSafeHttpUrl(link)) continue;

    const hash = sha256(`${title}|${link}`);
    const existing = await db
      .select({ id: knowledgeRecords.id })
      .from(knowledgeRecords)
      .where(eq(knowledgeRecords.contentHash, hash))
      .limit(1);

    if (existing.length > 0) {
      duplicates += 1;
      continue;
    }

    // Crossref "created" is the metadata deposit date, not necessarily publication.
    const pubDate = normalizeCrossrefDateParts(
      work['published-online']?.['date-parts'] ||
      work['published-print']?.['date-parts'] ||
      work.published?.['date-parts'] ||
      work.issued?.['date-parts']
    );

    const journal = sanitizeUntrustedText(work['container-title']?.[0] || work.publisher || 'Crossref', 140);
    const looksEthiopiaPaper =
      /ethiopia|addis ababa|oromia|amhara|tigray|gondar|sidama|hawassa|abay|gerd|lalibela/i.test(
        title
      );
    if (!looksEthiopiaPaper) continue;

    const classified = await aiProvider.classifyCollectedItem(
      title,
      `Peer-reviewed research article published in ${journal}.`,
      journal
    );
    if (!classified.isEthiopiaRelevant && !looksEthiopiaPaper) continue;

    const classification = deriveEvidenceClassification({
      recordType: 'analysis',
      sourceCategory: source.category,
      verificationStatus: 'PUBLISHED',
    });
    const implStatus = deriveImplementationStatus({
      recordType: 'analysis',
      verificationStatus: 'PUBLISHED',
      title,
      summary: classified.evidenceSummary || journal,
    });

    const [createdRec] = await db
      .insert(knowledgeRecords)
      .values({
        slug: `${slugify(title) || 'research'}-${hash.slice(0, 8)}`,
        title,
        summary: classified.evidenceSummary || `Peer-reviewed research publication indexed via ${journal}.`,
        content: `${classified.evidenceSummary}\n\nIndexed via Crossref scholarly metadata (${journal}). Original publication DOI link: ${link}`,
        domain: classified.domain === 'news' ? 'education' : classified.domain,
        recordType: 'analysis',
        verificationStatus: 'PUBLISHED',
        reviewStatus: 'published',
        dataOrigin: 'live_collected',
        isSeedData: false,
        language: 'en',
        region: classified.entities.locations[0] || 'National',
        geographicCoverage: classified.entities.locations[0] ? 'regional' : 'national',
        issuingInstitution: journal,
        evidenceClassification: classification,
        implementationStatus: implStatus,
        sourceReliabilityScore: source.reliabilityScore,
        sourceId: source.id,
        sourceName: journal,
        sourceUrl: link,
        contentHash: hash,
        publishedAt: pubDate || 'Not provided',
        eventDate: pubDate,
        versionNumber: 1,
        entities: classified.entities,
        metadata: { collectedByJobId: jobId, doi: work.DOI, publicationDateStatus: pubDate ? 'publisher_provided' : 'missing' },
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
        changeReason: 'Initial live scholarly capture via Crossref.',
        changedBy: 'kaku_collector',
        sourceUrl: createdRec.sourceUrl,
      }).catch(() => {});
      await linkRecordToEntities(createdRec).catch(() => 0);
      inserted += 1;
    }
  }

  return { fetched: items.length, inserted, duplicates, retryCount };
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
    const linkNode = $(el);
    const structuredTitle = linkNode.find('h1, h2, h3, h4, [class*="title"], [class*="heading"]').first().text();
    const accessibleTitle = linkNode.attr('aria-label') || linkNode.attr('title') || '';
    const firstTextLine = linkNode.text().split(/[\\r\\n]+/).map((part) => part.trim()).find(Boolean) || '';
    const rawText = normalizeHeadlineTitle(structuredTitle || accessibleTitle || firstTextLine || linkNode.text());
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
    const articlePath = new URL(absUrl).pathname;
    const isPmoArticle =
      source.domain === 'pmo.gov.et' &&
      /\/(news|press-release|press-releases|statement|statements|speeches|speech|article)\//i.test(articlePath);
    const isGcsArticle =
      source.domain === 'www.gcs.gov.et' &&
      /\/(en\/)?(news|press-release|press-releases|statements|articles)\//i.test(articlePath);

    if (isEnaArticle || isUndpArticle || isPmoArticle || isGcsArticle) {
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

    // Headline-only HTML capture is a discovery lead. Never invent article text or dates.
    const recType = source.category === 'official_ethiopian' ? 'official_announcement' : 'news';
    const verStatus = 'PENDING';
    let pubDate: string | null = null;
    const classified = {
      isEthiopiaRelevant: true,
      domain: 'news',
      recordType: recType,
      evidenceSummary: item.title,
      entities: { organizations: [source.publisher], locations: [], projects: [], topics: [] },
      requiresHumanReview: true,
    };
    let articleImageUrl: string | null = null;
    let articlePublishedDate: string | null = null;
    try {
      const { response: articleResponse } = await fetchWithRetry(item.link, {
        'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0 (+source attribution)',
        Accept: 'text/html,application/xhtml+xml',
      });
      const articleHtml = await articleResponse.text();
      const articlePage = cheerio.load(articleHtml);
      const imageCandidate =
        articlePage('meta[property="og:image"]').attr('content') ||
        articlePage('meta[name="twitter:image"]').attr('content') ||
        '';
      const absoluteImage = imageCandidate ? new URL(imageCandidate, item.link).toString() : '';
      if (absoluteImage.startsWith('https://') && isSafeHttpUrl(absoluteImage)) {
        articleImageUrl = absoluteImage;
      }
      articlePublishedDate = extractPublisherPublicationDate(articleHtml);
      pubDate = articlePublishedDate;
    } catch {
      // Article metadata extraction is best-effort; never block headline discovery.
    }
    const classification = deriveEvidenceClassification({
      recordType: recType,
      sourceCategory: source.category,
      verificationStatus: verStatus,
    });
    const implStatus = deriveImplementationStatus({
      recordType: recType,
      verificationStatus: verStatus,
      title: item.title,
      summary: item.title,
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
        reviewStatus: 'published',
        dataOrigin: 'live_collected',
        isSeedData: false,
        language: source.language || 'en',
        region: classified.entities.locations[0] || 'National',
        geographicCoverage: classified.entities.locations[0] ? 'regional' : 'national',
        issuingInstitution: source.publisher,
        evidenceClassification: classification,
        implementationStatus: implStatus,
        sourceReliabilityScore: source.reliabilityScore,
        sourceId: source.id,
        sourceName: source.publisher,
        sourceUrl: item.link,
        contentHash: hash,
        publishedAt: pubDate || 'Not provided',
        eventDate: pubDate,
        versionNumber: 1,
        entities: classified.entities,
        metadata: {
          collectedByJobId: jobId,
          collectionMethod: 'html_headlines',
          sourceCategory: source.category,
          publicationDateStatus: pubDate ? 'publisher_page_metadata' : 'missing',
          researchStatus: 'research_not_completed',
          claimVerification: 'not_independently_verified',
          imageUrl: articleImageUrl,
          imageSourceUrl: articleImageUrl ? item.link : null,
          imageAttribution: articleImageUrl ? source.publisher : null,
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
    const [source] = await db.select().from(sources).where(eq(sources.id, sourceId)).limit(1);
    if (!source) {
      throw new Error(`Source ${sourceId} not found.`);
    }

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

      let researchedItems = 0;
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
        const research = researchedItems < 2
          ? await aiProvider.researchCollectedNews({
              title: item.title,
              excerpt: usableExcerpt,
              originalPublisher: source.publisher,
              originalUrl: item.link,
            }).catch((error) => {
              console.warn('News research fallback; retain source excerpt only:', error);
              return null;
            })
          : null;
        if (researchedItems < 2) researchedItems += 1;
        const recordVerificationStatus = 'PENDING';
        const classified = await aiProvider.classifyCollectedItem(
          item.title,
          usableExcerpt,
          source.publisher
        );
        const recordSummary = research?.summary || (hasUsableExcerpt ? (classified.evidenceSummary || usableExcerpt) : item.title);
        const researchSourceList = research?.citations || [];
        const researchSourceText = researchSourceList.length
          ? researchSourceList.map((citation, index) => `[${index + 1}] ${citation.title} — ${citation.publisher}: ${citation.url}`).join('\n')
          : 'No independent web-grounding citations were returned. This item remains a discovery lead and requires further source research.';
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
            summary: recordSummary,
            content: hasUsableExcerpt || research
              ? `KAKU research summary (AI-assisted; editorial review pending):\n${recordSummary}\n\nOriginal source: ${source.publisher} — ${item.link}\n\nAdditional sources discovered during research:\n${researchSourceText}\n\nResearch timestamp: ${research?.researchedAt || 'Not completed'}; this is not a publisher publication date.`
              : `Headline-only discovery reference. The publisher feed supplied no usable article excerpt, so KAKU has not established the underlying claims. Consult the original publisher before relying on this item: ${item.link}`,
            domain: classified.domain,
            recordType: rssRecType,
            verificationStatus: recordVerificationStatus,
            reviewStatus: 'published',
            dataOrigin: 'live_collected',
            isSeedData: false,
            language: source.language || 'en',
            region: classified.entities.locations[0] || 'National',
            geographicCoverage: classified.entities.locations[0] ? 'regional' : 'national',
            issuingInstitution: source.publisher,
            evidenceClassification: rssClassification,
            implementationStatus: rssImplStatus,
            sourceReliabilityScore: source.reliabilityScore,
            sourceId: source.id,
            sourceName: source.publisher,
            sourceUrl: item.link,
            contentHash,
            publishedAt: parsedDate || 'Not provided',
            eventDate: parsedDate,
            versionNumber: 1,
            entities: classified.entities,
            metadata: {
              collectedByJobId: job.id,
              sourceCategory: source.category,
              publicationDateStatus: parsedDate ? 'publisher_provided' : 'missing',
              excerptStatus: hasUsableExcerpt ? 'usable_publisher_excerpt' : 'headline_only_no_usable_excerpt',
              claimVerification: 'not_independently_verified',
              researchStatus: research ? 'ai_researched_pending_editorial_review' : 'research_not_completed',
              researchModel: research?.model || null,
              researchTimestamp: research?.researchedAt || null,
              researchCitations: researchSourceList,
              imageUrl: item.imageUrl,
              imageSourceUrl: item.imageUrl ? item.link : null,
              imageAttribution: item.imageUrl ? source.publisher : null,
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
      const { response, retryCount: rc } = await fetchWithRetry(source.feedUrl, {
        'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0',
      });
      retryCount = rc;
      fetched = 1;
      await response.text();
    }

    await db
      .update(sources)
      .set({
        healthStatus: 'active_collecting',
        consecutiveFailures: 0,
        totalRecordsCollected: source.totalRecordsCollected + inserted,
        lastSuccessfulCollection: new Date(),
        nextRunAt,
        lastError: null,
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
        details: { domain: source.domain, nextRunAt: nextRunAt.toISOString() },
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

let pendingNewsResearchRunning = false;
let lastPendingNewsResearchAt = 0;

/**
 * Drain a small queue of newly collected stories that were not researched
 * inline. This keeps collection jobs bounded while ensuring the backlog
 * progresses automatically without an editor manually starting each item.
 */
export async function researchPendingNewsRecords(): Promise<{ researched: number; remaining: number }> {
  if (pendingNewsResearchRunning || !process.env.GEMINI_API_KEY) {
    return { researched: 0, remaining: 0 };
  }
  if (Date.now() - lastPendingNewsResearchAt < 15 * 60 * 1000) {
    return { researched: 0, remaining: 0 };
  }
  pendingNewsResearchRunning = true;
  try {
    const pending = await db
      .select({
        id: knowledgeRecords.id,
        title: knowledgeRecords.title,
        summary: knowledgeRecords.summary,
        sourceName: knowledgeRecords.sourceName,
        sourceUrl: knowledgeRecords.sourceUrl,
        metadata: knowledgeRecords.metadata,
      })
      .from(knowledgeRecords)
      .where(
        and(
          eq(knowledgeRecords.dataOrigin, 'live_collected'),
          sql`metadata ->> 'researchStatus' = 'research_not_completed'`
        )
      )
      .orderBy(knowledgeRecords.collectedAt)
      .limit(2);

    if (pending.length > 0) lastPendingNewsResearchAt = Date.now();
    let researched = 0;
    for (const record of pending) {
      if (!record.sourceUrl || !isSafeHttpUrl(record.sourceUrl)) continue;
      const result = await aiProvider.researchCollectedNews({
        title: record.title,
        excerpt: record.summary,
        originalPublisher: record.sourceName,
        originalUrl: record.sourceUrl,
      });
      if (!result) continue;
      const citationsText = result.citations.length
        ? result.citations.map((citation, index) => `[${index + 1}] ${citation.title} — ${citation.publisher}: ${citation.url}`).join('\\n')
        : 'No additional web-grounding citations were returned.';
      await db
        .update(knowledgeRecords)
        .set({
          summary: result.summary,
          content: `KAKU research summary (AI-assisted; editorial review pending):\\n${result.summary}\\n\\nOriginal source: ${record.sourceName} — ${record.sourceUrl}\\n\\nAdditional sources discovered during research:\\n${citationsText}\\n\\nResearch timestamp: ${result.researchedAt}. This is not a publisher publication date.`,
          metadata: {
            ...(record.metadata || {}),
            researchStatus: 'ai_researched_pending_editorial_review',
            researchModel: result.model,
            researchTimestamp: result.researchedAt,
            researchCitations: result.citations,
            claimVerification: 'not_independently_verified',
          },
          updatedAt: new Date(),
        })
        .where(eq(knowledgeRecords.id, record.id));
      researched += 1;
    }
    return { researched, remaining: Math.max(0, pending.length - researched) };
  } finally {
    pendingNewsResearchRunning = false;
  }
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
      await researchPendingNewsRecords();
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
