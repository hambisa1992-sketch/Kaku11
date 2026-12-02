import assert from 'node:assert/strict';
import test from 'node:test';
import { isCompleteCoordinatePair, normalizeTourismName } from '../src/services/tourismIntake.ts';
import { getTourismSourceRegistry } from '../src/services/tourismSourceRegistry.ts';

test('tourism name normalization creates candidates without asserting identity', () => {
  assert.equal(normalizeTourismName('  Harar-Jugol '), 'harar jugol');
  assert.equal(normalizeTourismName('Lalibela’s Churches'), 'lalibelas churches');
  assert.equal(normalizeTourismName('  Bale   Mountains '), 'bale mountains');
});

test('coordinates require a complete in-range pair', () => {
  assert.equal(isCompleteCoordinatePair(9.03, 38.74), true);
  assert.equal(isCompleteCoordinatePair(91, 38.74), false);
  assert.equal(isCompleteCoordinatePair(9.03, null), false);
  assert.equal(isCompleteCoordinatePair(undefined, undefined), false);
});

test('source registry is empty when no tourism sources are registered', () => {
  const registry = getTourismSourceRegistry([]);
  assert.deepEqual(registry.sources, []);
  assert.equal(registry.summary.registered, 0);
});

test('source registry only reflects supplied database records', () => {
  const registry = getTourismSourceRegistry([{
    id: 8, name: 'Registered source', publisher: 'Publisher', country: 'Ethiopia',
    category: 'tourism', feedUrl: 'https://example.org', sourceType: 'rss',
    language: 'en', accessNotes: 'Rights not assessed', healthStatus: 'registered_unintegrated',
  }]);
  assert.equal(registry.sources.length, 1);
  assert.equal(registry.sources[0].publisher, 'Publisher');
  assert.equal(registry.summary.discoveryOnly, 1);
});
