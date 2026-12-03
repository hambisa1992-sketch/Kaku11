import { isSafeHttpUrl } from './security.ts';

export interface FactualProvenanceInput {
  sourceUrl?: string | null;
  sourcePublisher?: string | null;
  publishedAt?: string | null;
  geographicScope?: string | null;
}

export type ProvenanceField = 'sourceUrl' | 'sourcePublisher' | 'publishedAt' | 'geographicScope';

export function isCalendarDate(value: string | null | undefined): boolean {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/**
 * Publication dates later than the current UTC calendar date are not eligible
 * to support present-tense factual claims. Unknown dates remain unknown.
 */
export function isFuturePublicationDate(value: string | null | undefined, asOf = new Date()): boolean {
  if (!value) return false;
  const match = value.match(/^(\d{4}-\d{2}-\d{2})(?:$|T)/);
  if (!match || !isCalendarDate(match[1])) return false;
  return match[1] > asOf.toISOString().slice(0, 10);
}

/** Return only a genuine source publication date; never substitute a reporting period. */
export function sourcePublicationDateLabel(value: unknown, asOf = new Date()): string {
  if (typeof value !== 'string') return 'Unknown — source publication date not recorded';
  const match = value.match(/^(\d{4}-\d{2}-\d{2})(?:$|T)/);
  if (!match || !isCalendarDate(match[1]) || isFuturePublicationDate(match[1], asOf)) {
    return 'Unknown — source publication date not recorded';
  }
  return match[1];
}

/** Indicator names deserve a strong match so a single exact indicator term is not discarded. */
export function scoreIndicatorQueryMatch(
  tokens: string[],
  label: string,
  searchableText: string,
): number {
  const normalizedLabel = label.toLowerCase();
  const haystack = searchableText.toLowerCase();
  return tokens.reduce((score, token) => {
    if (normalizedLabel.includes(token)) return score + 2.6;
    if (haystack.includes(token)) return score + 0.9;
    return score;
  }, 0);
}

export function normalizeGeographicScope(locations: unknown): string | null {
  if (!Array.isArray(locations)) return null;
  const normalized = [...new Set(
    locations
      .filter((value): value is string => typeof value === 'string')
      .map((value) => value.trim())
      .filter(Boolean),
  )];
  return normalized.length ? normalized.join(', ') : null;
}

export function missingFactualProvenance(input: FactualProvenanceInput): ProvenanceField[] {
  const missing: ProvenanceField[] = [];
  if (!input.sourceUrl || !isSafeHttpUrl(input.sourceUrl)) missing.push('sourceUrl');
  if (!input.sourcePublisher?.trim()) missing.push('sourcePublisher');
  if (!isCalendarDate(input.publishedAt) || isFuturePublicationDate(input.publishedAt)) missing.push('publishedAt');
  if (!input.geographicScope?.trim()) missing.push('geographicScope');
  return missing;
}

export function assertFactualProvenance(input: FactualProvenanceInput): void {
  const missing = missingFactualProvenance(input);
  if (missing.length) {
    throw new Error(`Factual record cannot be published: missing or invalid evidence metadata (${missing.join(', ')}).`);
  }
}

export function hasPublicFactualProvenance(record: {
  sourceUrl?: unknown;
  sourceName?: unknown;
  sourcePublisher?: unknown;
  sourcePublishedAt?: unknown;
  publishedAt?: unknown;
  reportingPeriod?: unknown;
  observationPeriod?: unknown;
  observedDate?: unknown;
  referenceYear?: unknown;
  geographicScope?: unknown;
  geographicCoverage?: unknown;
  verificationStatus?: unknown;
  reviewStatus?: unknown;
  dataOrigin?: unknown;
}): boolean {
  // A future publication date invalidates the record even when its reporting period is historical.
  const hasFuturePublicationDate = [record.sourcePublishedAt, record.publishedAt]
    .some((value) => typeof value === 'string' && isFuturePublicationDate(value));
  if (hasFuturePublicationDate) return false;

  const publisher = typeof record.sourcePublisher === 'string'
    ? record.sourcePublisher
    : record.sourceName;
  const directDate = [record.sourcePublishedAt, record.publishedAt, record.observedDate]
    .some((value) => typeof value === 'string' && isCalendarDate(value) && !isFuturePublicationDate(value));
  const periodDate = [record.reportingPeriod, record.observationPeriod]
    .some((value) => {
      if (typeof value !== 'string') return false;
      const year = value.match(/\b(?:19|20)\d{2}\b/)?.[0];
      return Boolean(year && Number(year) <= new Date().getUTCFullYear());
    });
  const referenceYear = typeof record.referenceYear === 'number'
    && Number.isInteger(record.referenceYear)
    && record.referenceYear >= 1000
    && record.referenceYear <= new Date().getUTCFullYear();
  const sourceDate = directDate || periodDate || referenceYear;
  const scope = typeof record.geographicScope === 'string'
    ? record.geographicScope
    : record.geographicCoverage;
  const status = typeof record.verificationStatus === 'string'
    ? record.verificationStatus.toUpperCase()
    : '';
  return Boolean(
    typeof record.sourceUrl === 'string' &&
    isSafeHttpUrl(record.sourceUrl) &&
    typeof publisher === 'string' &&
    publisher.trim() &&
    sourceDate &&
    typeof scope === 'string' &&
    scope.trim() &&
    ['VERIFIED', 'CORROBORATED', 'PUBLISHED'].includes(status) &&
    !['PENDING', 'UNVERIFIED', 'DISPUTED', 'REJECTED'].includes(status) &&
    record.dataOrigin !== 'seed_reference' &&
    (record.reviewStatus === undefined || record.reviewStatus === null || record.reviewStatus === 'published'),
  );
}

export function normalizeAiDiscoveryStatus(isAiGenerated: boolean): {
  verificationStatus: 'UNVERIFIED' | null;
  reviewStatus: 'pending_review' | null;
  evidenceClassification: 'unverified_claim' | null;
} {
  return isAiGenerated
    ? {
        verificationStatus: 'UNVERIFIED',
        reviewStatus: 'pending_review',
        evidenceClassification: 'unverified_claim',
      }
    : { verificationStatus: null, reviewStatus: null, evidenceClassification: null };
}

export function hasValidCoordinates(latitude: unknown, longitude: unknown): boolean {
  return typeof latitude === 'number' && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90 &&
    typeof longitude === 'number' && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
}
