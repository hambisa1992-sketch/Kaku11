import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assertFactualProvenance,
  isCalendarDate,
  missingFactualProvenance,
  normalizeAiDiscoveryStatus,
  normalizeGeographicScope,
} from '../src/lib/evidencePolicy.ts';

test('factual publication requires source URL, publisher, publication date and geographic scope', () => {
  assert.deepEqual(missingFactualProvenance({
    sourceUrl: 'https://example.org/report',
    sourcePublisher: 'Example Publisher',
    publishedAt: '2026-11-30',
    geographicScope: 'Ethiopia, national',
  }), []);
  assert.deepEqual(missingFactualProvenance({}), [
    'sourceUrl', 'sourcePublisher', 'publishedAt', 'geographicScope',
  ]);
});

test('invalid URLs and non-calendar publication dates cannot satisfy provenance', () => {
  assert.deepEqual(missingFactualProvenance({
    sourceUrl: 'javascript:alert(1)',
    sourcePublisher: 'Publisher',
    publishedAt: '2026-02-30',
    geographicScope: 'Regional',
  }), ['sourceUrl', 'publishedAt']);
  assert.equal(isCalendarDate('2026-12-01'), true);
  assert.equal(isCalendarDate('2026-2-1'), false);
  assert.equal(isCalendarDate('not provided'), false);
});

test('provenance assertion blocks incomplete factual records', () => {
  assert.throws(() => assertFactualProvenance({
    sourceUrl: 'https://example.org/report',
    sourcePublisher: 'Publisher',
    publishedAt: 'not provided',
    geographicScope: '',
  }), /missing or invalid evidence metadata/);
});

test('AI discoveries are always unverified and held for human review', () => {
  assert.deepEqual(normalizeAiDiscoveryStatus(true), {
    verificationStatus: 'UNVERIFIED',
    reviewStatus: 'pending_review',
    evidenceClassification: 'unverified_claim',
  });
  assert.deepEqual(normalizeAiDiscoveryStatus(false), {
    verificationStatus: null,
    reviewStatus: null,
    evidenceClassification: null,
  });
});

test('unknown geographic scope stays unknown instead of being inferred', () => {
  assert.equal(normalizeGeographicScope([]), null);
  assert.equal(normalizeGeographicScope(undefined), null);
  assert.equal(normalizeGeographicScope(['', '  ']), null);
  assert.equal(normalizeGeographicScope(['Nekemte', ' Nekemte ', 'East Wollega']), 'Nekemte, East Wollega');
  assert.equal(normalizeGeographicScope(['Oromia', 42, null]), 'Oromia');
});
