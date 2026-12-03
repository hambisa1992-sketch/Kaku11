import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assertFactualProvenance,
  isCalendarDate,
  isFuturePublicationDate,
  missingFactualProvenance,
  normalizeAiDiscoveryStatus,
  normalizeGeographicScope,
  hasPublicFactualProvenance,
  hasValidCoordinates,
  scoreIndicatorQueryMatch,
  sourcePublicationDateLabel,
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
  assert.deepEqual(missingFactualProvenance({
    sourceUrl: 'https://example.org/report',
    sourcePublisher: 'Publisher',
    publishedAt: '2027-02-01',
    geographicScope: 'Ethiopia',
  }), ['publishedAt']);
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

test('public factual retrieval requires a source publication date, scope and reviewed status', () => {
  const complete = {
    sourceUrl: 'https://example.org/report',
    sourceName: 'Example Publisher',
    sourcePublishedAt: '2026-11-30',
    reportingPeriod: '2025 Annual',
    geographicScope: 'Ethiopia, national',
    verificationStatus: 'PUBLISHED',
    dataOrigin: 'live_api',
  };
  assert.equal(hasPublicFactualProvenance(complete), true);
  assert.equal(hasPublicFactualProvenance({ ...complete, sourcePublishedAt: null }), false);
  assert.equal(hasPublicFactualProvenance({
    ...complete, sourcePublishedAt: null, reportingPeriod: '2025 Annual',
  }), false);
  assert.equal(hasPublicFactualProvenance({ ...complete, sourceUrl: null }), false);
  assert.equal(hasPublicFactualProvenance({ ...complete, sourceName: '' }), false);
  assert.equal(hasPublicFactualProvenance({ ...complete, sourcePublishedAt: null, reportingPeriod: 'unknown' }), false);
  assert.equal(hasPublicFactualProvenance({ ...complete, sourcePublishedAt: null, reportingPeriod: 'not a period' }), false);
  assert.equal(hasPublicFactualProvenance({ ...complete, sourcePublishedAt: '2026-99-45', reportingPeriod: 'unknown' }), false);
  assert.equal(hasPublicFactualProvenance({ ...complete, geographicScope: null }), false);
  assert.equal(hasPublicFactualProvenance({ ...complete, verificationStatus: 'UNVERIFIED' }), false);
  assert.equal(hasPublicFactualProvenance({ ...complete, verificationStatus: 'PENDING' }), false);
  assert.equal(hasPublicFactualProvenance({ ...complete, verificationStatus: 'DISPUTED' }), false);
  assert.equal(hasPublicFactualProvenance({ ...complete, dataOrigin: 'seed_reference' }), false);
  assert.equal(hasPublicFactualProvenance({ ...complete, reviewStatus: 'pending_review' }), false);
  assert.equal(hasPublicFactualProvenance({ ...complete, reviewStatus: 'draft' }), false);
  assert.equal(hasPublicFactualProvenance({ ...complete, reviewStatus: 'archived' }), false);
});


test('map coordinates must be complete, finite and within geographic bounds', () => {
  assert.equal(hasValidCoordinates(9.03, 38.74), true);
  assert.equal(hasValidCoordinates(-90, -180), true);
  assert.equal(hasValidCoordinates(90, 180), true);
  assert.equal(hasValidCoordinates(null, 38.74), false);
  assert.equal(hasValidCoordinates(9.03, null), false);
  assert.equal(hasValidCoordinates(Number.NaN, 38.74), false);
  assert.equal(hasValidCoordinates(91, 38.74), false);
  assert.equal(hasValidCoordinates(9.03, 181), false);
});


test('future publication dates are excluded from current factual evidence', () => {
  const asOf = new Date('2026-12-03T12:00:00.000Z');
  assert.equal(isFuturePublicationDate('2027-02-01', asOf), true);
  assert.equal(isFuturePublicationDate('2026-12-04T08:00:00Z', asOf), true);
  assert.equal(isFuturePublicationDate('2026-12-03', asOf), false);
  assert.equal(isFuturePublicationDate('2024-07-09', asOf), false);
  assert.equal(isFuturePublicationDate('unknown', asOf), false);
  assert.equal(hasPublicFactualProvenance({
    sourceUrl: 'https://example.org/report',
    sourceName: 'Example Publisher',
    sourcePublishedAt: '2027-02-01',
    geographicScope: 'Ethiopia, national',
    verificationStatus: 'VERIFIED',
    dataOrigin: 'live_api',
  }), false);
  assert.equal(hasPublicFactualProvenance({
    sourceUrl: 'https://example.org/report',
    sourceName: 'Example Publisher',
    reportingPeriod: '2027 Annual',
    geographicScope: 'Ethiopia, national',
    verificationStatus: 'VERIFIED',
    dataOrigin: 'live_api',
  }), false);
  assert.equal(hasPublicFactualProvenance({
    sourceUrl: 'https://example.org/report',
    sourceName: 'Example Publisher',
    referenceYear: 2027,
    geographicScope: 'Ethiopia, national',
    verificationStatus: 'VERIFIED',
    dataOrigin: 'live_api',
  }), false);
});


test('source publication dates are never inferred from reporting periods', () => {
  const asOf = new Date('2026-12-03T12:00:00.000Z');
  assert.equal(sourcePublicationDateLabel('2026-11-30', asOf), '2026-11-30');
  assert.equal(sourcePublicationDateLabel('2026-11-30T08:00:00Z', asOf), '2026-11-30');
  assert.equal(sourcePublicationDateLabel('2027-02-01', asOf), 'Unknown — source publication date not recorded');
  assert.equal(sourcePublicationDateLabel('2025/26 FY', asOf), 'Unknown — source publication date not recorded');
  assert.equal(sourcePublicationDateLabel(null, asOf), 'Unknown — source publication date not recorded');
});

test('a single exact economic indicator label match is sufficient for retrieval', () => {
  assert.equal(scoreIndicatorQueryMatch(['inflation'], 'Inflation', 'inflation consumer prices'), 2.6);
  assert.equal(scoreIndicatorQueryMatch(['credit'], 'Bank lending', 'credit growth cap'), 0.9);
  assert.equal(scoreIndicatorQueryMatch(['inflation', 'credit'], 'Inflation', 'inflation credit growth'), 3.5);
  assert.equal(scoreIndicatorQueryMatch(['tourism'], 'Inflation', 'consumer prices'), 0);
});


test('future source publication dates are rejected even when the reporting period is historical', () => {
  const common = {
    sourceUrl: 'https://example.org/report',
    sourceName: 'Example Publisher',
    reportingPeriod: '2025 Annual',
    geographicScope: 'Ethiopia, national',
    verificationStatus: 'VERIFIED',
    dataOrigin: 'live_api',
  };
  assert.equal(hasPublicFactualProvenance({ ...common, sourcePublishedAt: '2027-02-01' }), false);
  assert.equal(hasPublicFactualProvenance({ ...common, publishedAt: '2027-02-01' }), false);
  assert.equal(hasPublicFactualProvenance({ ...common, sourcePublishedAt: '2026-11-30' }), true);
});
