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
  if (!isCalendarDate(input.publishedAt)) missing.push('publishedAt');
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
  const publisher = typeof record.sourcePublisher === 'string'
    ? record.sourcePublisher
    : record.sourceName;
  const sourceDate = [
    record.sourcePublishedAt,
    record.publishedAt,
    record.reportingPeriod,
    record.observationPeriod,
    record.observedDate,
    record.referenceYear,
  ].some((value) => {
    if (typeof value !== 'string' && typeof value !== 'number') return false;
    const normalized = String(value).trim().toLowerCase();
    return normalized.length > 0 && !['unknown', 'not provided', 'n/a', 'null'].includes(normalized);
  });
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
    record.dataOrigin !== 'seed_reference' &&
    record.reviewStatus !== 'pending_review',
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
