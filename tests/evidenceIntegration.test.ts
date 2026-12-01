import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { eq } from 'drizzle-orm';
import { createPool, db } from '../src/db/index.ts';
import { knowledgeRecordVersions, knowledgeRecords } from '../src/db/schema.ts';
import {
  createNationalMemoryRecord,
  getNationalMemoryRecordWithHistory,
  queryNationalMemory,
  reviseNationalMemoryRecord,
} from '../src/services/nationalMemory.ts';

const createdIds: number[] = [];

after(async () => {
  for (const id of createdIds) {
    await db.delete(knowledgeRecordVersions).where(eq(knowledgeRecordVersions.knowledgeRecordId, id));
    await db.delete(knowledgeRecords).where(eq(knowledgeRecords.id, id));
  }
  await createPool().end();
});

test('National Memory keeps AI discoveries pending and preserves prior evidence on revision', async () => {
  const suffix = `integration-${Date.now()}`;
  const published = await createNationalMemoryRecord({
    title: `Integration test record ${suffix}`,
    summary: 'A test-only source-reported record used to validate provenance and version history.',
    content: 'This record is generated only inside the isolated CI database and is not a real national fact.',
    domain: 'discovery',
    recordType: 'briefing',
    verificationStatus: 'PUBLISHED',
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
