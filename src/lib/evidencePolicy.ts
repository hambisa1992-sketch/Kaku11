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
