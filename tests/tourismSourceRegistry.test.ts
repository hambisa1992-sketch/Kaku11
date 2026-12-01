import test from 'node:test';
import assert from 'node:assert/strict';
import { getTourismSourceRegistry, NATIONAL_TOURISM_SOURCES } from '../src/services/tourismSourceRegistry.ts';

test('national tourism source registry has stable unique identifiers and HTTPS URLs', () => {
  const ids = NATIONAL_TOURISM_SOURCES.map((source) => source.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.length >= 10);
  for (const source of NATIONAL_TOURISM_SOURCES) {
    assert.match(source.url, /^https:\/\//);
    assert.ok(source.publisher.length > 0);
    assert.ok(source.jurisdiction.length > 0);
  }
});

test('discovery leads are not represented as integrated or rights-cleared sources', () => {
  assert.ok(NATIONAL_TOURISM_SOURCES.every((source) => source.integrationStatus === 'discovery_only'));
  assert.ok(NATIONAL_TOURISM_SOURCES.every((source) => source.contentRightsStatus === 'not_assessed'));
});

test('registry summary reports integration status without implying collection', () => {
  const registry = getTourismSourceRegistry();
  assert.equal(registry.summary.registered, NATIONAL_TOURISM_SOURCES.length);
  assert.equal(registry.summary.discoveryOnly, NATIONAL_TOURISM_SOURCES.length);
  assert.equal(registry.summary.connectorConfigured, 0);
  assert.equal(registry.summary.collecting, 0);
  assert.equal(registry.summary.editoriallyReviewed, 0);
  assert.match(registry.notice, /discovery leads only/i);
});
