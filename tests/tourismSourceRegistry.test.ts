import assert from 'node:assert/strict';
import test from 'node:test';
import { getTourismSourceRegistry } from '../src/services/tourismSourceRegistry.ts';

test('tourism source registry returns no invented records for an empty database result', () => {
  const result = getTourismSourceRegistry([]);
  assert.deepEqual(result.sources, []);
  assert.equal(result.summary.registered, 0);
  assert.equal(result.summary.collecting, 0);
});

test('tourism registry maps only the database fields supplied by source registration', () => {
  const [source] = getTourismSourceRegistry([{
    id: 41, name: 'Registered source', publisher: 'Publisher', country: 'Ethiopia',
    category: 'tourism', feedUrl: 'https://example.org', sourceType: 'web_public',
    language: 'en', accessNotes: 'Rights not assessed', healthStatus: 'registered_unintegrated',
  }]).sources;
  assert.equal(source.id, '41');
  assert.equal(source.publisher, 'Publisher');
  assert.equal(source.url, 'https://example.org');
  assert.equal(source.integrationStatus, 'discovery_only');
  assert.equal(source.contentRightsStatus, 'not_assessed');
});
