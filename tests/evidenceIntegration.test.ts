import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { eq } from 'drizzle-orm';
import { createPool, db } from '../src/db/index.ts';
import { businessDirectory, businessVerificationItems, communitySubmissions, knowledgeRecordVersions, knowledgeRecords, nationalProjectHistory, nationalProjects } from '../src/db/schema.ts';
import { reviewKnowledgeContribution, submitKnowledgeContribution } from '../src/services/openKnowledge.ts';
import {
  createNationalMemoryRecord,
  getNationalMemoryRecordWithHistory,
  queryNationalMemory,
  reviseNationalMemoryRecord,
} from '../src/services/nationalMemory.ts';
import { getCitiesDirectory } from '../src/services/cityIntelligence.ts';
import { getEntityDirectory, getEthiopiaOpportunityGraph } from '../src/services/knowledgeGraph.ts';
import { getNationalAssets } from '../src/services/nationalAssets.ts';
import { getTravelDestinationsWithBusinesses } from '../src/services/travelCompanion.ts';
import { updateObservatoryProjectWithHistory } from '../src/services/nationalObservatory.ts';
import { updateVerificationDimensionItem } from '../src/services/trustNetwork.ts';

const createdIds: number[] = [];
const createdProjectIds: number[] = [];
const createdBusinessIds: number[] = [];
const createdVerificationItemIds: number[] = [];
const createdSubmissionIds: number[] = [];

after(async () => {
  for (const id of createdSubmissionIds) {
    await db.delete(communitySubmissions).where(eq(communitySubmissions.id, id));
  }
  for (const id of createdVerificationItemIds) {
    await db.delete(businessVerificationItems).where(eq(businessVerificationItems.id, id));
  }
  for (const id of createdBusinessIds) {
    await db.delete(businessDirectory).where(eq(businessDirectory.id, id));
  }
  for (const id of createdProjectIds) {
    await db.delete(nationalProjectHistory).where(eq(nationalProjectHistory.projectId, id));
    await db.delete(nationalProjects).where(eq(nationalProjects.id, id));
  }
  for (const id of createdIds) {
    await db.delete(knowledgeRecordVersions).where(eq(knowledgeRecordVersions.knowledgeRecordId, id));
    await db.delete(knowledgeRecords).where(eq(knowledgeRecords.id, id));
  }
  await createPool().end();
});

test('empty national datasets remain empty instead of generating example records', async () => {
  const [cities, assets, entities, graph, travel] = await Promise.all([
    getCitiesDirectory(),
    getNationalAssets(),
    getEntityDirectory({}),
    getEthiopiaOpportunityGraph(),
    getTravelDestinationsWithBusinesses(),
  ]);
  assert.equal(cities.totalCities, 0);
  assert.equal(assets.assets.length, 0);
  assert.equal(entities.entities.length, 0);
  assert.equal(graph.summary.totalNodes, 0);
  assert.equal(graph.summary.totalEdges, 0);
  assert.equal(travel.destinations.length, 0);
  assert.equal(travel.businesses.length, 0);
});

test('project status changes archive complete before-and-after states with new evidence', async () => {
  const suffix = `project-integration-${Date.now()}`;
  const [project] = await db.insert(nationalProjects).values({
    slug: suffix,
    name: `CI test project ${suffix}`,
    description: 'Test-only project record for history validation; not a national project.',
    sector: 'test_fixture',
    region: 'Test scope',
    locationName: 'Test location only',
    responsibleOrg: 'KAKU CI fixture',
    announcedDate: '2026-01-01',
    status: 'Planned',
    expectedBenefits: 'No real-world benefits; test fixture only.',
    verificationStatus: 'VERIFIED',
    dataOrigin: 'test_fixture',
    supportingSources: [{
      name: 'KAKU CI test fixture',
      url: `https://example.org/${suffix}`,
      publishedDate: '2026-01-01',
    }],
    sourcePublisher: 'KAKU CI test fixture',
    sourcePublishedAt: '2026-01-01',
    geographicScope: 'Test fixture scope only',
    lastVerifiedAt: '2026-01-01',
  }).returning();
  createdProjectIds.push(project.id);

  const result = await updateObservatoryProjectWithHistory(project.id, {
    status: 'Under construction',
    verificationStatus: 'VERIFIED',
    changeReason: 'CI integration test checks source-backed project history.',
    sourceUrl: `https://example.org/${suffix}/update`,
    sourcePublisher: 'KAKU CI revised fixture',
    sourcePublishedAt: '2026-02-01',
    geographicScope: 'Test fixture scope only, revised',
  }, 'ci@example.invalid');

  assert.ok(result);
  assert.equal(result.project.status, 'Under construction');
  assert.equal(result.historyEntry.previousStatus, 'Planned');
  assert.equal(result.historyEntry.newStatus, 'Under construction');
  assert.ok(result.historyEntry.previousState);
  assert.ok(result.historyEntry.newState);
});

test('business verification cannot be promoted without dated source provenance', async () => {
  const suffix = `business-integration-${Date.now()}`;
  const [business] = await db.insert(businessDirectory).values({
    slug: suffix,
    name: `CI test business ${suffix}`,
    category: 'test_fixture',
    region: 'Test region',
    cityTown: 'Test town',
    address: 'Test address only',
    summary: 'Test-only business profile; not a real listing.',
    description: 'Synthetic CI fixture, not a factual business listing.',
    contactPhone: '+0000000000',
    verificationStatus: 'UNVERIFIED',
    status: 'pending_review',
  }).returning();
  createdBusinessIds.push(business.id);

  const [item] = await db.insert(businessVerificationItems).values({
    businessId: business.id,
    dimension: 'business_identity',
    evidenceType: 'test_document',
    evidenceReference: 'CI-only fixture',
    verificationMethod: 'automated_integration_test',
    status: 'under_review',
  }).returning();
  createdVerificationItemIds.push(item.id);

  await assert.rejects(
    updateVerificationDimensionItem(item.id, {
      status: 'verified',
      reviewedBy: 'ci@example.invalid',
    }),
    /Factual record cannot be published/,
  );

  const verified = await updateVerificationDimensionItem(item.id, {
    status: 'verified',
    reviewedBy: 'ci@example.invalid',
    sourcePublisher: 'KAKU CI test fixture',
    sourceUrl: `https://example.org/${suffix}/license`,
    sourcePublishedAt: '2026-02-01',
    geographicScope: 'Test fixture scope only',
  });
  assert.equal(verified.status, 'verified');
  assert.equal(verified.sourcePublisher, 'KAKU CI test fixture');
});

test('National Memory keeps AI discoveries pending and preserves prior evidence on revision', async () => {
  const suffix = `integration-${Date.now()}`;
  const published = await createNationalMemoryRecord({
    title: `Integration test record ${suffix}`,
    summary: 'A test-only source-reported record used to validate provenance and version history.',
    content: 'This record is generated only inside the isolated CI database and is not a real national fact.',
    domain: 'discovery',
    recordType: 'briefing',
    verificationStatus: 'VERIFIED',
    region: null,
    geographicCoverage: 'Test fixture scope only',
    sourceName: 'KAKU CI test fixture',
    sourceUrl: `https://example.org/kaku-ci/${suffix}`,
    publishedAt: '2026-01-15',
    dataOrigin: 'test_fixture',
    actorEmail: 'ci@example.invalid',
  });
  createdIds.push(published.record.id);

  assert.equal(published.record.reviewStatus, 'published');
  assert.equal(published.record.verificationStatus, 'PUBLISHED');

  const revised = await reviseNationalMemoryRecord(published.record.id, {
    summary: 'Revised test-only summary with a new traceable source.',
    content: 'This revised text exists only to test immutable source and version history in CI.',
    sourceUrl: `https://example.org/kaku-ci/${suffix}/revision`,
    sourcePublisher: 'KAKU CI revised fixture',
    geographicCoverage: 'Test fixture scope only, revision',
    publishedAt: '2026-02-15',
    changeType: 'editorial_correction',
    changeReason: 'Integration test verifies that the previous evidence snapshot remains available.',
  }, 'ci@example.invalid');

  assert.equal(revised.record.versionNumber, 2);
  const history = await getNationalMemoryRecordWithHistory(published.record.id);
  assert.ok(history);
  assert.equal(history.versions.length, 2);
  assert.ok(history.versions.some((version) => version.sourceUrl === `https://example.org/kaku-ci/${suffix}`));
  assert.equal(history.record.sourceUrl, `https://example.org/kaku-ci/${suffix}/revision`);

  const ai = await createNationalMemoryRecord({
    title: `AI discovery test ${suffix}`,
    summary: 'An AI-generated test discovery that must remain unverified until human review.',
    content: 'Synthetic test payload. Not a national fact.',
    domain: 'discovery',
    recordType: 'analysis',
    verificationStatus: 'VERIFIED',
    region: null,
    geographicCoverage: 'Test fixture scope only',
    sourceName: 'KAKU CI test fixture',
    sourceUrl: `https://example.org/kaku-ci/${suffix}/ai`,
    publishedAt: '2026-01-15',
    dataOrigin: 'ai_hypothesis',
    isAiGenerated: true,
    actorEmail: 'ci@example.invalid',
  });
  createdIds.push(ai.record.id);
  assert.equal(ai.record.verificationStatus, 'UNVERIFIED');
  assert.equal(ai.record.reviewStatus, 'pending_review');

  const publicMemory = await queryNationalMemory({ q: suffix, limit: 100 });
  assert.ok(publicMemory.records.some((record) => record.id === published.record.id));
  assert.ok(!publicMemory.records.some((record) => record.id === ai.record.id));
});

test('community contribution approval requires evidence and publishes source-reported memory', async () => {
  const suffix = `contribution-integration-${Date.now()}`;
  const incomplete = await submitKnowledgeContribution({
    submissionType: 'regional_public_data',
    domain: 'discovery',
    region: 'Test locality',
    title: `Incomplete contribution ${suffix}`,
    summary: 'Test-only contribution with deliberately incomplete source evidence.',
    submitterName: 'KAKU CI fixture',
    submitterEmail: 'ci@example.invalid',
  });
  createdSubmissionIds.push(incomplete.id);

  await assert.rejects(
    reviewKnowledgeContribution(incomplete.id, {
      status: 'approved',
      reviewerNotes: 'Approval must be blocked without source provenance.',
      reviewedBy: 'ci@example.invalid',
    }),
    /Factual record cannot be published/,
  );

  const [stillPending] = await db.select().from(communitySubmissions)
    .where(eq(communitySubmissions.id, incomplete.id)).limit(1);
  assert.equal(stillPending.status, 'pending_review');

  const complete = await submitKnowledgeContribution({
    submissionType: 'regional_public_data',
    domain: 'discovery',
    region: 'Test locality',
    title: `Evidence-backed contribution ${suffix}`,
    summary: 'A test-only contribution used to verify evidence-preserving editorial approval.',
    sourceUrl: `https://example.org/kaku-ci/contribution/${suffix}`,
    sourcePublisher: 'KAKU CI test fixture',
    sourcePublishedAt: '2026-03-01',
    geographicScope: 'Test locality only; no national factual claim',
    submitterName: 'KAKU CI fixture',
    submitterEmail: 'ci@example.invalid',
  });
  createdSubmissionIds.push(complete.id);

  const approved = await reviewKnowledgeContribution(complete.id, {
    status: 'approved',
    reviewerNotes: 'CI verifies approval records source-reported status.',
    reviewedBy: 'ci@example.invalid',
  });
  assert.equal(approved.status, 'approved');

  const memory = await queryNationalMemory({ q: suffix, limit: 100 });
  const published = memory.records.find((record) => record.title === complete.title);
  assert.ok(published);
  assert.equal(published.verificationStatus, 'PUBLISHED');
  assert.equal(published.reviewStatus, 'published');
  assert.equal(published.sourceName, 'KAKU CI test fixture');
  assert.equal(published.sourceUrl, `https://example.org/kaku-ci/contribution/${suffix}`);
  assert.equal(published.geographicCoverage, 'Test locality only; no national factual claim');
});
