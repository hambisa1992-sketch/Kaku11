import { sanitizeUntrustedText } from '../lib/security.ts';
import type { RetrievedEvidence } from './aiProvider.ts';

interface OpenAlexWork {
  id?: string;
  title?: string | null;
  publication_year?: number | null;
  doi?: string | null;
  landing_page_url?: string | null;
  primary_location?: {
    landing_page_url?: string | null;
    source?: { display_name?: string | null } | null;
  } | null;
  authorships?: Array<{ author?: { display_name?: string | null } | null }>;
  abstract_inverted_index?: Record<string, number[]> | null;
  type?: string | null;
}

interface OpenAlexResponse {
  results?: OpenAlexWork[];
}

function reconstructAbstract(index?: Record<string, number[]> | null): string {
  if (!index) return '';
  const words: Array<[number, string]> = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const position of positions) words.push([position, word]);
  }
  return words.sort((a, b) => a[0] - b[0]).map((item) => item[1]).join(' ');
}

/**
 * Free, unauthenticated OpenAlex scholarly discovery.
 * Returned works are discovery candidates only; metadata is not proof that
 * a claim is true and must never be promoted to verified evidence automatically.
 */
export async function discoverOpenAlexWorks(question: string, limit = 5): Promise<RetrievedEvidence[]> {
  const query = sanitizeUntrustedText(question, 400).trim();
  if (query.length < 3) return [];

  const url = new URL('https://api.openalex.org/works');
  url.searchParams.set('search', query);
  url.searchParams.set('per-page', String(Math.min(Math.max(limit, 1), 5)));
  url.searchParams.set(
    'select',
    'id,title,publication_year,doi,landing_page_url,primary_location,authorships,abstract_inverted_index,type'
  );
  url.searchParams.set('sort', 'relevance_score:desc');

  try {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'KAKU-Ethiopia/1.0 (https://kaku-ethiopia.pages.dev; scholarly discovery)',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      console.warn('OpenAlex discovery unavailable:', response.status);
      return [];
    }
    const payload = (await response.json()) as OpenAlexResponse;
    return (payload.results || []).flatMap((work, index) => {
      const title = sanitizeUntrustedText(work.title || '', 240);
      const sourceUrl = work.doi
        ? (work.doi.startsWith('http') ? work.doi : `https://doi.org/${work.doi.replace(/^doi:/i, '')}`)
        : work.primary_location?.landing_page_url || work.landing_page_url || work.id || '';
      if (!title || !/^https:\/\//i.test(sourceUrl)) return [];

      const abstract = sanitizeUntrustedText(reconstructAbstract(work.abstract_inverted_index), 900);
      const authors = (work.authorships || [])
        .slice(0, 4)
        .map((item) => sanitizeUntrustedText(item.author?.display_name || '', 70))
        .filter(Boolean);
      const year = Number.isInteger(work.publication_year) ? String(work.publication_year) : 'Unknown';
      const publisher = sanitizeUntrustedText(
        work.primary_location?.source?.display_name || 'OpenAlex indexed scholarly work',
        120
      );
      const summary = [
        `Academic discovery record. Publication year: ${year}. Work type: ${work.type || 'not specified'}.`,
        authors.length ? `Authors: ${authors.join('; ')}.` : '',
        abstract ? `Abstract: ${abstract}` : 'Abstract not available in OpenAlex metadata.',
        'This is a discovery candidate, not a verified factual claim.',
      ].filter(Boolean).join(' ');

      return [{
        id: -(index + 1),
        title,
        summary,
        domain: 'research',
        verificationStatus: 'UNVERIFIED',
        evidenceClassification: 'academic_discovery_candidate',
        sourceName: publisher,
        sourceUrl,
        publishedAt: 'Unknown',
        referencePeriod: year === 'Unknown' ? null : `Publication year ${year}`,
        region: null,
      }];
    });
  } catch (error) {
    console.warn('OpenAlex discovery failed; continuing with KAKU internal evidence:', error);
    return [];
  }
}
