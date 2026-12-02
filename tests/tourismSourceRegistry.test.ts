import test from 'node:test';
import assert from 'node:assert/strict';
import { getTourismSourceRegistry } from '../src/services/tourismSourceRegistry.ts';

const registered = [{
  id: 17,
  name: 'Publisher supplied source',
  publisher: 'Publisher supplied by admin',
  country: 'Ethiopia',
  category: 'tourism',
  feedUrl: 'https://example.org/feed',
  sourceType: 'rss',
  language: 'en',
  accessNotes: 'Access and reuse terms require review.',
  healthStatus: 'registered_unintegrated',
}];

test('tourism source registry reflects only database-registered source rows', () => {
  const registry = getTourismSourceRegistry(registered);
  assert.equal(registry.sources.length, 1);
  assert.equal(registry.sources[0].id, '17');
  assert.equal(registry.sources[0].publisher, 'Publisher supplied by admin');
  assert.equal(registry.sources[0].url, 'https://example.org/feed');
  assert.equal(registry.summary.registered, 1);
  assert.equal(registry.summary.discoveryOnly, 1);
});

test('collection status is derived from the registered source health state', () => {
  const collecting = getTourismSourceRegistry([{ ...registered[0], healthStatus: 'active_collecting' }]);
  assert.equal(collecting.sources[0].integrationStatus, 'collecting');
  assert.equal(collecting.summary.collecting, 1);
});

test('empty database registry remains honestly empty', () => {
  const registry = getTourismSourceRegistry([]);
  assert.deepEqual(registry.sources, []);
  assert.equal(registry.summary.registered, 0);
});
