import { and, eq, ne } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';
import { claimEvidence, knowledgeRecords } from '../db/schema.ts';

export type EvidenceVerdict =
  | 'VERIFIED'
  | 'CORROBORATED'
  | 'PUBLISHED'
  | 'PENDING'
  | 'DISPUTED'
  | 'OUTDATED'
  | 'UNVERIFIED';

export interface ClaimEvaluationInput {
  id?: number;
  claimKey: string;
  claim: string;
  stance: string; // 'supports' | 'disputes' | 'contextualizes'
  sourcePublisher: string;
  sourceCategory: string; // 'official_ethiopian' | 'independent_ethiopian' | 'international_media' | 'international_org' | 'research_industry'
  originEventSignature?: string | null;
  sourceUrl: string;
  excerpt: string;
  publishedDate: string;
  requiresHumanReview?: boolean;
  humanReviewedBy?: string | null;
}

export interface EvaluatedClaimCluster {
  claimKey: string;
  claim: string;
  verdict: EvidenceVerdict;
  totalArticles: number;
  independentOriginCount: number;
  echoDuplicatesDetected: number;
  officialSourcesCount: number;
  independentSourcesCount: number;
  hasConflict: boolean;
  isOutdated: boolean;
  requiresHumanReview: boolean;
  humanReviewed: boolean;
  latestPublishedDate: string;
  oldestPublishedDate: string;
  explanation: string;
  evidenceItems: ClaimEvaluationInput[];
}

export function evaluateClaimCluster(
  claimKey: string,
  items: ClaimEvaluationInput[],
  referenceNow = new Date()
): EvaluatedClaimCluster {
  const sorted = [...items].sort((a, b) => b.publishedDate.localeCompare(a.publishedDate));
  const representativeClaim = sorted[0]?.claim || '';

  const supporting = sorted.filter((i) => i.stance !== 'disputes');
  const disputing = sorted.filter((i) => i.stance === 'disputes');

  // Deduplicate press-release / wire echoes: multiple articles sharing originEventSignature count as ONE independent origin
  const uniqueOrigins = new Map<string, ClaimEvaluationInput>();
  for (const item of supporting) {
    const originSig =
      item.originEventSignature && item.originEventSignature.trim().length > 0
        ? `origin:${item.originEventSignature.trim().toLowerCase()}`
        : `pub:${item.sourcePublisher.toLowerCase()}:${item.sourceUrl.toLowerCase()}`;
    if (!uniqueOrigins.has(originSig)) {
      uniqueOrigins.set(originSig, item);
    }
  }

  const independentOriginCount = uniqueOrigins.size;
  const echoDuplicatesDetected = Math.max(0, supporting.length - independentOriginCount);

  const distinctCategories = new Set(Array.from(uniqueOrigins.values()).map((i) => i.sourceCategory));
  const officialSourcesCount = Array.from(uniqueOrigins.values()).filter(
    (i) => i.sourceCategory === 'official_ethiopian'
  ).length;
  const independentSourcesCount = Array.from(uniqueOrigins.values()).filter(
    (i) => i.sourceCategory !== 'official_ethiopian'
  ).length;

  const latestDateStr = sorted[0]?.publishedDate || '';
  const oldestDateStr = sorted[sorted.length - 1]?.publishedDate || '';
  const latestMs = Date.parse(latestDateStr);
  const ageDays = Number.isNaN(latestMs)
    ? 0
    : Math.floor((referenceNow.getTime() - latestMs) / (1000 * 60 * 60 * 24));
  const isOutdated = ageDays > 540;

  const requiresHumanReview = sorted.some((i) => Boolean(i.requiresHumanReview));
  const humanReviewed = sorted.some((i) => Boolean(i.humanReviewedBy));
  const hasConflict = disputing.length > 0;

  let verdict: EvidenceVerdict = 'UNVERIFIED';
  let explanation = '';

  if (hasConflict) {
    verdict = 'DISPUTED';
    explanation = `${supporting.length} supporting vs ${disputing.length} disputing source(s) identified (${independentOriginCount} independent origin(s)).`;
  } else if (isOutdated) {
    verdict = 'OUTDATED';
    explanation = `Latest supporting source is from ${latestDateStr} (${ageDays} days old) and requires fresh corroboration.`;
  } else if (independentOriginCount >= 2 && distinctCategories.size >= 2 && humanReviewed) {
    verdict = 'VERIFIED';
    explanation = `Corroborated across ${independentOriginCount} independent origins (${distinctCategories.size} source categories) with editorial human review.`;
  } else if (independentOriginCount >= 2 && (independentSourcesCount >= 1 || distinctCategories.size >= 2)) {
    verdict = 'CORROBORATED';
    explanation = `Corroborated across ${independentOriginCount} independent origin(s)${echoDuplicatesDetected > 0 ? ` (${echoDuplicatesDetected} shared press-release echo deduplicated)` : ''}.`;
  } else if (supporting.length >= 1) {
    verdict = 'PUBLISHED';
    explanation =
      echoDuplicatesDetected > 0
        ? `Supported by ${supporting.length} articles tracing back to 1 shared original release (${echoDuplicatesDetected} echo(es) collapsed).`
        : `Attributed to 1 primary origin (${sorted[0]?.sourcePublisher || 'source'}); independent corroboration pending.`;
  } else {
    verdict = 'PENDING';
    explanation = 'Awaiting primary source evidence.';
  }

  return {
    claimKey,
    claim: representativeClaim,
    verdict,
    totalArticles: sorted.length,
    independentOriginCount,
    echoDuplicatesDetected,
    officialSourcesCount,
    independentSourcesCount,
    hasConflict,
    isOutdated,
    requiresHumanReview,
    humanReviewed,
    latestPublishedDate: latestDateStr,
    oldestPublishedDate: oldestDateStr,
    explanation,
    evidenceItems: sorted,
  };
}

export async function getCorroborationReport(): Promise<EvaluatedClaimCluster[]> {
  const rows = await db
    .select({
      claim: claimEvidence,
      recordTitle: knowledgeRecords.title,
      recordSlug: knowledgeRecords.slug,
      recordDomain: knowledgeRecords.domain,
      recordSourceName: knowledgeRecords.sourceName,
      recordSourceUrl: knowledgeRecords.sourceUrl,
      recordPublishedAt: knowledgeRecords.publishedAt,
      recordGeographicCoverage: knowledgeRecords.geographicCoverage,
      recordVerificationStatus: knowledgeRecords.verificationStatus,
      recordReviewStatus: knowledgeRecords.reviewStatus,
      recordDataOrigin: knowledgeRecords.dataOrigin,
    })
    .from(claimEvidence)
    .innerJoin(knowledgeRecords, eq(claimEvidence.knowledgeRecordId, knowledgeRecords.id))
    .where(and(eq(knowledgeRecords.reviewStatus, 'published'), ne(knowledgeRecords.dataOrigin, 'seed_reference')));

  const eligibleRows = rows.filter((row) =>
    hasPublicFactualProvenance({
      sourceUrl: row.recordSourceUrl,
      sourceName: row.recordSourceName,
      publishedAt: row.recordPublishedAt,
      geographicCoverage: row.recordGeographicCoverage,
      verificationStatus: row.recordVerificationStatus,
      reviewStatus: row.recordReviewStatus,
      dataOrigin: row.recordDataOrigin,
    }) &&
    hasPublicFactualProvenance({
      sourceUrl: row.claim.sourceUrl,
      sourcePublisher: row.claim.sourcePublisher,
      sourcePublishedAt: row.claim.publishedDate,
      geographicScope: row.recordGeographicCoverage,
      verificationStatus: row.claim.confidenceStatus,
      reviewStatus: row.recordReviewStatus,
      dataOrigin: row.recordDataOrigin,
    })
  );
  const clusters = new Map<string, ClaimEvaluationInput[]>();
  for (const row of eligibleRows) {
    const c = row.claim;
    const key = c.claimKey || `rec-${c.knowledgeRecordId}-${c.id}`;
    const list = clusters.get(key) || [];
    list.push({
      id: c.id,
      claimKey: key,
      claim: c.claim,
      stance: c.stance,
      sourcePublisher: c.sourcePublisher,
      sourceCategory: c.sourceCategory,
      originEventSignature: c.originEventSignature,
      sourceUrl: c.sourceUrl,
      excerpt: c.excerpt,
      publishedDate: c.publishedDate,
      requiresHumanReview: c.requiresHumanReview,
      humanReviewedBy: c.humanReviewedBy,
    });
    clusters.set(key, list);
  }

  return Array.from(clusters.entries())
    .map(([key, items]) => evaluateClaimCluster(key, items))
    .sort((a, b) => b.latestPublishedDate.localeCompare(a.latestPublishedDate));
}
