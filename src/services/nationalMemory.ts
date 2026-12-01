import { and, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  claimEvidence,
  knowledgeRecords,
  knowledgeRecordVersions,
  sources,
} from '../db/schema.ts';
import { isSafeHttpUrl, sanitizeUntrustedText, sha256, slugify } from '../lib/security.ts';
import { assertFactualProvenance } from '../lib/evidencePolicy.ts';

export type EvidenceClassification =
  | 'verified_fact'
  | 'official_announcement'
  | 'reported_information'
  | 'estimate'
  | 'analysis'
  | 'forecast'
  | 'unverified_claim';

export type ImplementationStatus =
  | 'announced'
  | 'enacted'
  | 'under_implementation'
  | 'completed'
  | 'planned'
  | 'disputed'
  | 'not_applicable';

export function deriveEvidenceClassification(input: {
  recordType: string;
  sourceCategory?: string | null;
  verificationStatus: string;
  isForecast?: boolean;
}): EvidenceClassification {
  if (input.isForecast) return 'forecast';
  const recType = input.recordType.toLowerCase();
  const ver = input.verificationStatus.toUpperCase();
  const cat = (input.sourceCategory || '').toLowerCase();

  if (ver === 'VERIFIED' && recType !== 'news') {
    return 'verified_fact';
  }
  if (recType === 'official_announcement' || cat === 'official_ethiopian') {
    return 'official_announcement';
  }
  if (recType === 'analysis' || recType === 'briefing' || recType === 'guide') {
    return ver === 'CORROBORATED' ? 'verified_fact' : 'analysis';
  }
  if (ver === 'UNVERIFIED' || ver === 'PENDING') {
    return 'unverified_claim';
  }
  // News / media items never auto-promote to verified_fact
  return 'reported_information';
}

export function deriveImplementationStatus(input: {
  recordType: string;
  verificationStatus: string;
  title: string;
  summary: string;
}): ImplementationStatus {
  const combined = `${input.title} ${input.summary}`.toLowerCase();
  if (input.verificationStatus === 'DISPUTED') return 'disputed';
  if (/\b(planned|proposed|draft|memorandum|mou|pledge|blueprint)\b/.test(combined)) {
    return 'planned';
  }
  if (/\b(enacted|proclamation|directive issued|adopted|launched|effective)\b/.test(combined)) {
    return 'enacted';
  }
  if (/\b(under construction|ongoing|implementation|reform|expanding)\b/.test(combined)) {
    return 'under_implementation';
  }
  if (/\b(completed|commissioned|inaugurated|operational)\b/.test(combined)) {
    return 'completed';
  }
  if (input.recordType === 'official_announcement') return 'announced';
  return 'not_applicable';
}

let memoryBackfilled = false;

export async function ensureNationalMemoryBaseline(): Promise<void> {
  if (memoryBackfilled) return;

  const [records, allSources, existingVersions] = await Promise.all([
    db.select().from(knowledgeRecords),
    db.select().from(sources),
    db.select({ knowledgeRecordId: knowledgeRecordVersions.knowledgeRecordId }).from(knowledgeRecordVersions),
  ]);

  const sourceMap = new Map(allSources.map((s) => [s.id, s]));
  const versionedIds = new Set(existingVersions.map((v) => v.knowledgeRecordId));

  for (const rec of records) {
    const src = rec.sourceId ? sourceMap.get(rec.sourceId) : undefined;
    const inferredClassification = deriveEvidenceClassification({
      recordType: rec.recordType,
      sourceCategory: src?.category || (rec.metadata?.sourceCategory as string | undefined),
      verificationStatus: rec.verificationStatus,
    });
    const inferredImpl =
      rec.implementationStatus ||
      deriveImplementationStatus({
        recordType: rec.recordType,
        verificationStatus: rec.verificationStatus,
        title: rec.title,
        summary: rec.summary,
      });
    const reliability = src?.reliabilityScore || rec.sourceReliabilityScore || 80;
    const eventDate = rec.eventDate || rec.publishedAt;
    const issuingInstitution = rec.issuingInstitution || rec.sourceName;

    // Backfill Phase 3D metadata on legacy rows without altering historical content
    if (
      !rec.eventDate ||
      !rec.issuingInstitution ||
      !rec.implementationStatus ||
      rec.evidenceClassification === 'reported_information' && inferredClassification !== 'reported_information'
    ) {
      await db
        .update(knowledgeRecords)
        .set({
          eventDate,
          issuingInstitution,
          evidenceClassification: inferredClassification,
          implementationStatus: inferredImpl,
          sourceReliabilityScore: reliability,
          geographicCoverage: rec.region && rec.region !== 'National' ? 'regional' : 'national',
        })
        .where(eq(knowledgeRecords.id, rec.id));
    }

    if (!versionedIds.has(rec.id)) {
      await db.insert(knowledgeRecordVersions).values({
        knowledgeRecordId: rec.id,
        versionNumber: rec.versionNumber || 1,
        title: rec.title,
        summary: rec.summary,
        content: rec.content,
        verificationStatus: rec.verificationStatus,
        evidenceClassification: inferredClassification,
        implementationStatus: inferredImpl,
        publishedAt: rec.publishedAt,
        eventDate,
        changeType: 'initial_capture',
        changeReason: 'Initial National Memory baseline snapshot preserving original record state.',
        changedBy: 'kaku_memory_system',
        sourceUrl: rec.sourceUrl,
        sourcePublisher: rec.sourceName,
        geographicCoverage: rec.geographicCoverage,
      });
      versionedIds.add(rec.id);
    }
  }

  memoryBackfilled = true;
}

export async function createNationalMemoryRecord(input: {
  title: string;
  summary: string;
  content: string;
  domain: string;
  recordType: 'briefing' | 'news' | 'analysis' | 'official_announcement' | 'dataset' | 'guide';
  verificationStatus: 'VERIFIED' | 'CORROBORATED' | 'PUBLISHED' | 'PENDING' | 'DISPUTED' | 'UNVERIFIED';
  evidenceClassification?: EvidenceClassification;
  implementationStatus?: ImplementationStatus;
  region: string;
  geographicCoverage?: string;
  issuingInstitution?: string;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  eventDate?: string;
  sourceReliabilityScore?: number;
  retentionPolicy?: string;
  accessScope?: string;
  dataOrigin?: string;
  isAiGenerated?: boolean;
  actorEmail: string;
}) {
  assertFactualProvenance({
    sourceUrl: input.sourceUrl,
    sourcePublisher: input.sourceName,
    publishedAt: input.publishedAt,
    geographicScope: input.geographicCoverage,
  });
  if (!isSafeHttpUrl(input.sourceUrl)) {
    throw new Error('Source URL must be a valid public http/https URL.');
  }

  const cleanTitle = sanitizeUntrustedText(input.title, 240);
  const cleanSummary = sanitizeUntrustedText(input.summary, 600);
  const cleanContent = sanitizeUntrustedText(input.content, 5000);
  const hash = sha256(`${cleanTitle}|${input.sourceUrl.trim()}`);

  // Duplicate detection before inserting
  const existing = await db
    .select()
    .from(knowledgeRecords)
    .where(eq(knowledgeRecords.contentHash, hash))
    .limit(1);

  if (existing.length > 0) {
    return { record: existing[0], duplicateDetected: true };
  }

  const isAiOrigin =
    Boolean(input.isAiGenerated) ||
    input.dataOrigin === 'ai_hypothesis' ||
    input.dataOrigin === 'ai_generated';

  // Enforce Phase 3D rules:
  // 1. AI-generated hypotheses/assumptions NEVER auto-promote to VERIFIED or verified_fact.
  // 2. News items cannot auto-promote to verified_fact / VERIFIED on creation.
  const safeVerification = isAiOrigin
    ? 'UNVERIFIED'
    : input.recordType === 'news' && input.verificationStatus === 'VERIFIED'
      ? 'PUBLISHED'
      : input.verificationStatus;

  const classification =
    input.evidenceClassification ||
    deriveEvidenceClassification({
      recordType: input.recordType,
      verificationStatus: safeVerification,
    });

  const safeClassification: EvidenceClassification = isAiOrigin
    ? 'unverified_claim'
    : input.recordType === 'news' && classification === 'verified_fact'
      ? 'reported_information'
      : classification;

  const implStatus =
    input.implementationStatus ||
    deriveImplementationStatus({
      recordType: input.recordType,
      verificationStatus: safeVerification,
      title: cleanTitle,
      summary: cleanSummary,
    });

  const slug = `${slugify(cleanTitle) || 'memory-record'}-${hash.slice(0, 8)}`;

  const [created] = await db
    .insert(knowledgeRecords)
    .values({
      slug,
      title: cleanTitle,
      summary: cleanSummary,
      content: cleanContent,
      domain: input.domain,
      recordType: input.recordType,
      verificationStatus: safeVerification,
      reviewStatus: isAiOrigin ? 'pending_review' : 'published',
      dataOrigin: isAiOrigin ? 'ai_hypothesis' : input.dataOrigin || 'editorial_curated',
      isSeedData: false,
      language: 'en',
      region: sanitizeUntrustedText(input.region || 'National', 100),
      geographicCoverage: input.geographicCoverage!.trim(),
      issuingInstitution: sanitizeUntrustedText(input.issuingInstitution || input.sourceName, 160),
      evidenceClassification: safeClassification,
      implementationStatus: implStatus,
      sourceName: sanitizeUntrustedText(input.sourceName, 160),
      sourceUrl: input.sourceUrl.trim(),
      sourceReliabilityScore: input.sourceReliabilityScore,
      retentionPolicy: input.retentionPolicy || 'permanent_national_archive',
      accessScope: input.accessScope || 'public_published',
      contentHash: hash,
      publishedAt: input.publishedAt,
      eventDate: input.eventDate || input.publishedAt,
      versionNumber: 1,
      verifiedAt: safeVerification === 'VERIFIED' ? new Date() : null,
    })
    .returning();

  await db.insert(knowledgeRecordVersions).values({
    knowledgeRecordId: created.id,
    versionNumber: 1,
    title: created.title,
    summary: created.summary,
    content: created.content,
    verificationStatus: created.verificationStatus,
    evidenceClassification: created.evidenceClassification,
    implementationStatus: created.implementationStatus,
    publishedAt: created.publishedAt,
    eventDate: created.eventDate,
    changeType: 'initial_capture',
    changeReason: 'Initial National Memory entry created.',
    changedBy: input.actorEmail,
    sourceUrl: created.sourceUrl,
    sourcePublisher: created.sourceName,
    geographicCoverage: created.geographicCoverage,
  });

  return { record: created, duplicateDetected: false };
}

export async function reviseNationalMemoryRecord(
  recordId: number,
  patch: {
    title?: string;
    summary?: string;
    content?: string;
    verificationStatus?: 'VERIFIED' | 'CORROBORATED' | 'PUBLISHED' | 'PENDING' | 'DISPUTED' | 'OUTDATED' | 'UNVERIFIED';
    reviewStatus?: 'draft' | 'pending_review' | 'published' | 'archived';
    evidenceClassification?: EvidenceClassification;
    implementationStatus?: ImplementationStatus;
    eventDate?: string;
    publishedAt?: string;
    changeType: 'editorial_correction' | 'status_update' | 'source_corroboration' | 'retraction';
    changeReason: string;
    sourceUrl?: string;
    sourcePublisher?: string;
    geographicCoverage?: string;
  },
  actorEmail: string
) {
  const [existing] = await db
    .select()
    .from(knowledgeRecords)
    .where(eq(knowledgeRecords.id, recordId))
    .limit(1);

  if (!existing) {
    throw new Error('National Memory record not found.');
  }

  // Ensure current version is preserved in immutable history before mutating
  const existingVersions = await db
    .select()
    .from(knowledgeRecordVersions)
    .where(eq(knowledgeRecordVersions.knowledgeRecordId, recordId))
    .orderBy(desc(knowledgeRecordVersions.versionNumber));

  const currentVersionNum = existing.versionNumber || 1;
  if (!existingVersions.some((v) => v.versionNumber === currentVersionNum)) {
    await db.insert(knowledgeRecordVersions).values({
      knowledgeRecordId: existing.id,
      versionNumber: currentVersionNum,
      title: existing.title,
      summary: existing.summary,
      content: existing.content,
      verificationStatus: existing.verificationStatus,
      evidenceClassification: existing.evidenceClassification,
      implementationStatus: existing.implementationStatus,
      publishedAt: existing.publishedAt,
      eventDate: existing.eventDate,
      changeType: 'initial_capture',
      changeReason: 'Archived state prior to revision.',
      changedBy: 'system',
      sourceUrl: existing.sourceUrl,
      sourcePublisher: existing.sourceName,
      geographicCoverage: existing.geographicCoverage,
    });
  }

  const nextVersion = Math.max(currentVersionNum, existingVersions[0]?.versionNumber || 1) + 1;
  const nextTitle = patch.title ? sanitizeUntrustedText(patch.title, 240) : existing.title;
  const nextSummary = patch.summary ? sanitizeUntrustedText(patch.summary, 600) : existing.summary;
  const nextContent = patch.content ? sanitizeUntrustedText(patch.content, 5000) : existing.content;
  const nextVerification = patch.verificationStatus || existing.verificationStatus;
  const nextClassification = patch.evidenceClassification || existing.evidenceClassification;

  const isAiOrigin = existing.dataOrigin === 'ai_hypothesis' || existing.dataOrigin === 'ai_generated';
  const isAiPromotion =
    isAiOrigin && (nextVerification === 'VERIFIED' || nextVerification === 'CORROBORATED' || nextClassification === 'verified_fact');

  if (isAiPromotion) {
    if (patch.changeType !== 'source_corroboration') {
      throw new Error('AI-generated discoveries remain unverified until a source-corroboration review.');
    }
    if (!patch.sourceUrl || !patch.sourcePublisher || !patch.publishedAt || !patch.geographicCoverage) {
      throw new Error('AI discovery promotion requires new source URL, publisher, publication date, and geographic scope.');
    }
    assertFactualProvenance({
      sourceUrl: patch.sourceUrl,
      sourcePublisher: patch.sourcePublisher,
      publishedAt: patch.publishedAt,
      geographicScope: patch.geographicCoverage,
    });
  }

  const nextSourceUrl = patch.sourceUrl || existing.sourceUrl;
  const nextSourcePublisher = patch.sourcePublisher || existing.sourceName;
  const nextGeographicCoverage = patch.geographicCoverage || existing.geographicCoverage;
  const nextImpl = patch.implementationStatus || existing.implementationStatus;
  const nextPublishedAt = patch.publishedAt || existing.publishedAt;
  const nextEventDate = patch.eventDate || existing.eventDate || existing.publishedAt;

  const [updated] = await db
    .update(knowledgeRecords)
    .set({
      title: nextTitle,
      summary: nextSummary,
      content: nextContent,
      verificationStatus: nextVerification,
      reviewStatus: patch.reviewStatus || existing.reviewStatus,
      evidenceClassification: nextClassification,
      implementationStatus: nextImpl,
      publishedAt: nextPublishedAt,
      eventDate: nextEventDate,
      sourceUrl: nextSourceUrl,
      sourceName: nextSourcePublisher,
      geographicCoverage: nextGeographicCoverage,
      versionNumber: nextVersion,
      verifiedAt: nextVerification === 'VERIFIED' ? new Date() : existing.verifiedAt,
      updatedAt: new Date(),
    })
    .where(eq(knowledgeRecords.id, recordId))
    .returning();

  const [versionEntry] = await db
    .insert(knowledgeRecordVersions)
    .values({
      knowledgeRecordId: recordId,
      versionNumber: nextVersion,
      title: nextTitle,
      summary: nextSummary,
      content: nextContent,
      verificationStatus: nextVerification,
      evidenceClassification: nextClassification,
      implementationStatus: nextImpl,
      publishedAt: nextPublishedAt,
      eventDate: nextEventDate,
      changeType: patch.changeType,
      changeReason: sanitizeUntrustedText(patch.changeReason, 500),
      changedBy: actorEmail,
      sourceUrl: nextSourceUrl,
      sourcePublisher: nextSourcePublisher,
      geographicCoverage: nextGeographicCoverage,
    })
    .returning();

  return { record: updated, version: versionEntry };
}

export async function queryNationalMemory(filters: {
  domain?: string;
  classification?: string;
  implementationStatus?: string;
  region?: string;
  q?: string;
  limit?: number;
}) {
  await ensureNationalMemoryBaseline();

  const conditions = [eq(knowledgeRecords.reviewStatus, 'published')];
  if (filters.domain && filters.domain !== 'all') {
    conditions.push(eq(knowledgeRecords.domain, filters.domain));
  }
  if (filters.classification && filters.classification !== 'all') {
    conditions.push(eq(knowledgeRecords.evidenceClassification, filters.classification));
  }
  if (filters.implementationStatus && filters.implementationStatus !== 'all') {
    conditions.push(eq(knowledgeRecords.implementationStatus, filters.implementationStatus));
  }
  if (filters.region && filters.region !== 'all') {
    conditions.push(ilike(knowledgeRecords.region, `%${filters.region}%`));
  }
  if (filters.q && filters.q.trim()) {
    const p = `%${filters.q.trim()}%`;
    const searchCond = or(
      ilike(knowledgeRecords.title, p),
      ilike(knowledgeRecords.summary, p),
      ilike(knowledgeRecords.issuingInstitution, p)
    );
    if (searchCond) conditions.push(searchCond);
  }

  const rows = await db
    .select({
      id: knowledgeRecords.id,
      slug: knowledgeRecords.slug,
      title: knowledgeRecords.title,
      summary: knowledgeRecords.summary,
      domain: knowledgeRecords.domain,
      recordType: knowledgeRecords.recordType,
      verificationStatus: knowledgeRecords.verificationStatus,
      evidenceClassification: knowledgeRecords.evidenceClassification,
      implementationStatus: knowledgeRecords.implementationStatus,
      dataOrigin: knowledgeRecords.dataOrigin,
      region: knowledgeRecords.region,
      geographicCoverage: knowledgeRecords.geographicCoverage,
      issuingInstitution: knowledgeRecords.issuingInstitution,
      sourceName: knowledgeRecords.sourceName,
      sourceUrl: knowledgeRecords.sourceUrl,
      sourceReliabilityScore: knowledgeRecords.sourceReliabilityScore,
      publishedAt: knowledgeRecords.publishedAt,
      eventDate: knowledgeRecords.eventDate,
      versionNumber: knowledgeRecords.versionNumber,
      retentionPolicy: knowledgeRecords.retentionPolicy,
      accessScope: knowledgeRecords.accessScope,
    })
    .from(knowledgeRecords)
    .where(and(...conditions))
    .orderBy(desc(knowledgeRecords.eventDate), desc(knowledgeRecords.publishedAt))
    .limit(filters.limit || 100);

  const summary = {
    totalPublishedRecords: rows.length,
    byClassification: {
      verified_fact: rows.filter((r) => r.evidenceClassification === 'verified_fact').length,
      official_announcement: rows.filter((r) => r.evidenceClassification === 'official_announcement').length,
      reported_information: rows.filter((r) => r.evidenceClassification === 'reported_information').length,
      analysis: rows.filter((r) => r.evidenceClassification === 'analysis').length,
      estimate: rows.filter((r) => r.evidenceClassification === 'estimate').length,
      forecast: rows.filter((r) => r.evidenceClassification === 'forecast').length,
      unverified_claim: rows.filter((r) => r.evidenceClassification === 'unverified_claim').length,
    },
    disputedCount: rows.filter((r) => r.verificationStatus === 'DISPUTED').length,
    multiVersionCount: rows.filter((r) => (r.versionNumber || 1) > 1).length,
  };

  return { records: rows, summary };
}

export async function getNationalMemoryRecordWithHistory(recordId: number) {
  await ensureNationalMemoryBaseline();

  const [record] = await db
    .select()
    .from(knowledgeRecords)
    .where(eq(knowledgeRecords.id, recordId))
    .limit(1);

  if (!record) return null;

  const [versions, claims] = await Promise.all([
    db
      .select()
      .from(knowledgeRecordVersions)
      .where(eq(knowledgeRecordVersions.knowledgeRecordId, recordId))
      .orderBy(desc(knowledgeRecordVersions.versionNumber)),
    db
      .select()
      .from(claimEvidence)
      .where(eq(claimEvidence.knowledgeRecordId, recordId)),
  ]);

  return { record, versions, claims };
}
