import { db } from '../db/index.ts';
import { communitySubmissions } from '../db/schema.ts';
import { desc, eq } from 'drizzle-orm';
import { assertFactualProvenance } from '../lib/evidencePolicy.ts';
import { createNationalMemoryRecord } from './nationalMemory.ts';

export interface KnowledgeContributionInput {
  submissionType: 'research_paper' | 'regional_public_data' | 'destination_update' | 'cultural_heritage' | 'business_profile_claim';
  domain: string;
  region: string;
  title: string;
  organizationName?: string;
  summary: string;
  sourceUrl?: string;
  sourcePublisher?: string;
  sourcePublishedAt?: string;
  geographicScope?: string;
  submitterName: string;
  submitterEmail: string;
  contributorRole?: string;
  contentRightsNotice?: string;
}

export async function submitKnowledgeContribution(input: KnowledgeContributionInput) {
  const [created] = await db.insert(communitySubmissions).values({
    submissionType: input.submissionType,
    domain: input.domain,
    region: input.region,
    title: input.title,
    organizationName: input.organizationName || null,
    summary: input.summary,
    sourceUrl: input.sourceUrl || null,
    sourcePublisher: input.sourcePublisher || null,
    sourcePublishedAt: input.sourcePublishedAt || null,
    geographicScope: input.geographicScope || null,
    submitterName: input.submitterName,
    submitterEmail: input.submitterEmail,
    status: 'pending_review',
    reviewerNotes: `Content Rights Notice: ${input.contentRightsNotice || 'Standard Open Knowledge Attribution License'}`
  }).returning();

  return created;
}

export async function getKnowledgeContributions(statusFilter?: string) {
  if (statusFilter) {
    return await db.select().from(communitySubmissions)
      .where(eq(communitySubmissions.status, statusFilter))
      .orderBy(desc(communitySubmissions.createdAt));
  }
  return await db.select().from(communitySubmissions).orderBy(desc(communitySubmissions.createdAt));
}

export async function reviewKnowledgeContribution(
  id: number,
  decision: { status: 'approved' | 'rejected'; reviewerNotes: string; reviewedBy: string }
) {
  const [submission] = await db.select().from(communitySubmissions)
    .where(eq(communitySubmissions.id, id)).limit(1);

  if (!submission) throw new Error('Knowledge contribution not found.');

  if (decision.status === 'approved') {
    assertFactualProvenance({
      sourceUrl: submission.sourceUrl,
      sourcePublisher: submission.sourcePublisher,
      publishedAt: submission.sourcePublishedAt,
      geographicScope: submission.geographicScope,
    });

    await createNationalMemoryRecord({
      title: submission.title,
      summary: submission.summary,
      content: submission.summary,
      domain: submission.domain,
      recordType: submission.submissionType === 'research_paper' ? 'analysis' : 'briefing',
      verificationStatus: 'PUBLISHED',
      region: submission.region,
      geographicCoverage: submission.geographicScope!,
      issuingInstitution: submission.sourcePublisher!,
      sourceName: submission.sourcePublisher!,
      sourceUrl: submission.sourceUrl!,
      publishedAt: submission.sourcePublishedAt!,
      dataOrigin: 'approved_contribution',
      actorEmail: decision.reviewedBy,
    });
  }

  const [updated] = await db.update(communitySubmissions)
    .set({
      status: decision.status,
      reviewerNotes: decision.reviewerNotes,
      reviewedBy: decision.reviewedBy,
      reviewedAt: new Date()
    })
    .where(eq(communitySubmissions.id, id))
    .returning();

  return updated;
}
