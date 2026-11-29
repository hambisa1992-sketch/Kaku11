/**
 * Ethiopian primary-source economic observations.
 *
 * NBE exchange rates are machine-readable daily reference rates.
 * ESS CPI reports are indexed as official publications; this module deliberately
 * does not invent numeric CPI observations from report titles or metadata.
 */
export interface NbeRate {
  currencyCode: string;
  weightedAverage: number;
  buying: number | null;
  selling: number | null;
}
export interface NbeFxDay {
  date: string;
  rates: NbeRate[];
}
export interface EssCpiMetrics {
  headlineInflationYoy: number | null;
  inflationMom: number | null;
  foodInflationYoy: number | null;
  nonFoodInflationYoy: number | null;
  twelveMonthAverageInflation: number | null;
}
export interface EssRelease {
  title: string;
  url: string;
  reportingPeriod: string | null;
  publicationDate: string | null;
  metrics: EssCpiMetrics | null;
  extractionNote: string;
}
export interface EthiopiaPrimaryEconomicData {
  generatedAt: string;
  nbe: {
    sourceName: string;
    sourceUrl: string;
    methodologyNote: string;
    latest: NbeFxDay | null;
    usdHistory: Array<{ date: string; etbPerUsd: number }>;
    status: 'available' | 'unavailable';
    note: string;
  };
  ess: {
    sourceName: string;
    sourceUrl: string;
    status: 'release_index_available' | 'unavailable';
    releases: EssRelease[];
    monthlyObservations: Array<{
      reportingPeriod: string;
      publicationDate: string | null;
      headlineInflationYoy: number | null;
      inflationMom: number | null;
      foodInflationYoy: number | null;
      nonFoodInflationYoy: number | null;
      twelveMonthAverageInflation: number | null;
      sourceUrl: string;
      extractionNote: string;
    }>;
    note: string;
  };
  otherOfficialSources: Array<{ name: string; url: string; coverage: string; integrationStatus: string }>;
}

type NbeApiEntry = {
  date?: unknown;
  weighted_average?: unknown;
  buying?: unknown;
  selling?: unknown;
  currency?: { code?: unknown };
};

export function parseNbeRates(payload: unknown): NbeFxDay | null {
  if (!payload || typeof payload !== 'object') return null;
  const data = (payload as { data?: unknown }).data;
  if (!Array.isArray(data)) return null;
  const rates: NbeRate[] = [];
  let effectiveDate: string | null = null;
  for (const raw of data as NbeApiEntry[]) {
    const code = raw?.currency?.code;
    const date = raw?.date;
    const weightedAverage = Number(raw?.weighted_average);
    if (typeof code !== 'string' || !/^[A-Z]{3}$/.test(code)) continue;
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date > ethiopiaCalendarDate(new Date())) continue;
    if (!Number.isFinite(weightedAverage) || weightedAverage <= 0) continue;
    if (effectiveDate && effectiveDate !== date) continue;
    effectiveDate = date;
    const buying = Number(raw.buying);
    const selling = Number(raw.selling);
    rates.push({
      currencyCode: code,
      weightedAverage,
      buying: Number.isFinite(buying) && buying > 0 ? buying : null,
      selling: Number.isFinite(selling) && selling > 0 ? selling : null,
    });
  }
  if (!effectiveDate || rates.length === 0) return null;
  return { date: effectiveDate, rates: rates.sort((a, b) => a.currencyCode.localeCompare(b.currencyCode)) };
}

function ethiopiaCalendarDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Addis_Ababa',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function shiftIsoDate(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function stripHtml(value: string): string {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#8211;|&ndash;/gi, '–')
    .replace(/&#8217;|&rsquo;/gi, '’')
    .replace(/&#8216;|&lsquo;/gi, '‘')
    .replace(/&#8220;|&ldquo;/gi, '“')
    .replace(/&#8221;|&rdquo;/gi, '”')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractEssCpiReleaseLinks(html: string): Array<{ title: string; url: string }> {
  const releases = new Map<string, { title: string; url: string }>();
  const anchorPattern = /<a\b[^>]*href=["']([^"']*\/download\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const match of html.matchAll(anchorPattern)) {
    const rawUrl = match[1];
    const title = stripHtml(match[2]);
    if (!/consumer price index/i.test(title) || !rawUrl) continue;
    let url: string;
    try {
      url = new URL(rawUrl, 'https://ess.gov.et').toString();
    } catch {
      continue;
    }
    if (new URL(url).hostname !== 'ess.gov.et') continue;
    releases.set(url, { title, url });
  }
  return Array.from(releases.values()).slice(0, 8);
}

function extractEssPublicationDate(html: string): string | null {
  const text = stripHtml(html);
  const match = text.match(/Create Date\s+([A-Za-z]+\s+\d{1,2},\s+\d{4})/i);
  if (!match) return null;
  const parsed = new Date(match[1]);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString().slice(0, 10);
}

function extractEssReportingPeriod(title: string): string | null {
  const match = title.match(/Consumer Price Index[,\\s]+(.+)$/i);
  return match?.[1]?.trim() || null;
}

function extractPercent(text: string, pattern: RegExp): number | null {
  const match = text.match(pattern);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) && value >= 0 && value <= 250 ? value : null;
}

/** Extract only explicitly labelled percentages from the ESS release-page summary. */
export function extractEssCpiSummaryMetrics(html: string): EssCpiMetrics {
  const text = stripHtml(html);
  return {
    headlineInflationYoy: extractPercent(text, /year[- ]on[- ]year\\s+(?:general\\s+)?inflation rate\\s+(?:(?:rose|fell|increased|decreased|reached|stood|was|is)\\s+)?(?:to\\s+)?(\\d+(?:\\.\\d+)?)\\s*%/i),
    inflationMom: extractPercent(text, /month[- ]on[- ]month\\s+inflation(?: rate)?\\s+(?:(?:rose|fell|increased|decreased|reached|stood|was|is)\\s+)?(?:to\\s+)?(\\d+(?:\\.\\d+)?)\\s*%/i),
    foodInflationYoy: extractPercent(text, /food(?: and non[- ]alcoholic beverages)?\\s+inflation\\s+(?:(?:stood|reached|was|is|rose|fell)\\s+)?(?:at\\s+|to\\s+)?(\\d+(?:\\.\\d+)?)\\s*%/i),
    nonFoodInflationYoy: extractPercent(text, /non[- ]food\\s+inflation\\s+(?:(?:stood|reached|was|is|rose|fell)\\s+)?(?:at\\s+|to\\s+)?(\\d+(?:\\.\\d+)?)\\s*%/i),
    twelveMonthAverageInflation: extractPercent(text, /12[- ]month moving average (?:general )?inflation rate\\s+(?:(?:stood|reached|was|is)\\s+)?(?:at\\s+|to\\s+)?(\\d+(?:\\.\\d+)?)\\s*%/i),
  };
}

function hasEssCpiMetrics(metrics: EssCpiMetrics): boolean {
  return Object.values(metrics).some((value) => value !== null);
}


async function fetchText(url: string, timeoutMs = 10000): Promise<string> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0', Accept: 'text/html,application/json' },
  });
  if (!response.ok) throw new Error(`Source returned HTTP ${response.status}`);
  return response.text();
}

async function fetchNbeDay(date: string): Promise<NbeFxDay | null> {
  const url = new URL('https://api.nbe.gov.et/api/filter-exchange-rates');
  url.searchParams.set('date', date);
  const response = await fetch(url, {
    signal: AbortSignal.timeout(9000),
    headers: { 'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0', Accept: 'application/json' },
  });
  if (!response.ok) return null;
  return parseNbeRates(await response.json());
}

async function getNbeFx(): Promise<EthiopiaPrimaryEconomicData['nbe']> {
  const today = ethiopiaCalendarDate(new Date());
  const days = Array.from({ length: 30 }, (_, index) => shiftIsoDate(today, -index));
  const results: Array<NbeFxDay | null> = [];
  // Keep upstream traffic bounded: five NBE date lookups at a time.
  for (let index = 0; index < days.length; index += 5) {
    const batch = await Promise.all(days.slice(index, index + 5).map(async (date) => {
      try {
        const day = await fetchNbeDay(date);
        return day?.rates.some((rate) => rate.currencyCode === 'USD') ? day : null;
      } catch {
        return null;
      }
    }));
    results.push(...batch);
  }
  const history = results
    .filter((day): day is NbeFxDay => Boolean(day))
    .sort((a, b) => a.date.localeCompare(b.date));
  const latest = history[history.length - 1] ?? null;
  return {
    sourceName: 'National Bank of Ethiopia — Indicative Daily Exchange Rates',
    sourceUrl: 'https://nbe.gov.et/exchange/indicatives-rates/',
    methodologyNote: 'The NBE describes this as a weighted average of banks’ FX transactions on the previous business day. It is a reference rate, not a mandatory transaction rate.',
    latest,
    usdHistory: history.flatMap((day) => {
      const usd = day.rates.find((rate) => rate.currencyCode === 'USD');
      return usd ? [{ date: day.date, etbPerUsd: usd.weightedAverage }] : [];
    }),
    status: latest ? 'available' : 'unavailable',
    note: latest
      ? 'Only dates returned by the NBE API are shown; weekends and holidays may have no publication.'
      : 'No NBE daily rate could be retrieved. KAKU is not substituting a commercial-bank or parallel-market quote.',
  };
}

async function getEssReleases(): Promise<EthiopiaPrimaryEconomicData['ess']> {
  const sourceUrl = 'https://ess.gov.et/price/';
  try {
    const html = await fetchText(sourceUrl);
    const links = extractEssCpiReleaseLinks(html);
    const releases = await Promise.all(links.slice(0, 5).map(async (item) => {
      let publicationDate: string | null = null;
      let metrics: EssCpiMetrics | null = null;
      try {
        const reportPage = await fetchText(item.url);
        publicationDate = extractEssPublicationDate(reportPage);
        const extracted = extractEssCpiSummaryMetrics(reportPage);
        metrics = hasEssCpiMetrics(extracted) ? extracted : null;
      } catch {
        // The official release remains listed; date and metrics stay unknown.
      }
      return {
        ...item,
        reportingPeriod: extractEssReportingPeriod(item.title),
        publicationDate,
        metrics,
        extractionNote: metrics
          ? 'Percentages are extracted from the ESS release-page summary, not independently re-keyed from the PDF tables.'
          : 'No clearly labelled CPI percentages were found in the ESS release-page summary. Open the official report for its tables.',
      };
    }));
    const monthlyObservations = releases.flatMap((release) => release.metrics && release.reportingPeriod ? [{
      reportingPeriod: release.reportingPeriod,
      publicationDate: release.publicationDate,
      ...release.metrics,
      sourceUrl: release.url,
      extractionNote: release.extractionNote,
    }] : []);
    return {
      sourceName: 'Ethiopian Statistics Service — Consumer Price Statistics',
      sourceUrl,
      status: 'release_index_available',
      releases,
      monthlyObservations,
      note: 'Monthly percentages are extracted only when the ESS release page explicitly labels the metric. These are publisher-page summaries, not a machine-read PDF table or a harmonized CPI time series.',
    };
  } catch {
    return {
      sourceName: 'Ethiopian Statistics Service — Consumer Price Statistics',
      sourceUrl,
      status: 'unavailable',
      releases: [],
      monthlyObservations: [],
      note: 'The ESS release index could not be reached. No CPI value is being substituted.',
    };
  }
}

let cachedPayload: EthiopiaPrimaryEconomicData | null = null;
let cachedAt = 0;

export async function getEthiopiaPrimaryEconomicData(forceRefresh = false): Promise<EthiopiaPrimaryEconomicData> {
  if (!forceRefresh && cachedPayload && Date.now() - cachedAt < 15 * 60 * 1000) return cachedPayload;
  const [nbe, ess] = await Promise.all([getNbeFx(), getEssReleases()]);
  cachedPayload = {
    generatedAt: new Date().toISOString(),
    nbe,
    ess,
    otherOfficialSources: [
      {
        name: 'National Bank of Ethiopia — Statistics',
        url: 'https://nbe.gov.et/publications-statistics/statistics/',
        coverage: 'Price indexes, real sector, fiscal, external sector, monetary and financial statistics',
        integrationStatus: 'Official publication catalogue identified; individual report tables require structured extraction and validation.',
      },
      {
        name: 'IMF Data — World Economic Outlook',
        url: 'https://data.imf.org/en/datasets/IMF.RES:WEO',
        coverage: 'Macroeconomic historical series and institutional projections',
        integrationStatus: 'Official dataset identified; not yet ingested into the live scenario calculations.',
      },
    ],
  };
  cachedAt = Date.now();
  return cachedPayload;
}
