import assert from 'node:assert/strict';
import test from 'node:test';
import { isRegionMatch, normalizeRegionKey } from '../src/lib/regionMatching.ts';

test('administrative region matching is exact and does not infer from capital cities', () => {
  assert.equal(isRegionMatch('Oromia Regional State', 'oromia', 'Oromia Regional State'), true);
  assert.equal(isRegionMatch('Addis Ababa', 'oromia', 'Oromia Regional State'), false);
  assert.equal(isRegionMatch('Adama', 'oromia', 'Oromia Regional State'), false);
  assert.equal(isRegionMatch('East Shewa Zone', 'oromia', 'Oromia Regional State'), true);
});

test('Sidama, South Ethiopia, and geographic features remain distinct', () => {
  assert.equal(isRegionMatch('Sidama Regional State', 'sidama', 'Sidama Regional State'), true);
  assert.equal(isRegionMatch('Sidama', 'south-ethiopia', 'South Ethiopia Regional State'), false);
  assert.equal(isRegionMatch('Rift Valley', 'oromia', 'Oromia Regional State'), false);
  assert.equal(isRegionMatch('Rift Valley', 'sidama', 'Sidama Regional State'), false);
});

test('chartered cities and regional aliases resolve only to their own administrative units', () => {
  assert.equal(isRegionMatch('Dire Dawa City Administration', 'dire-dawa', 'Dire Dawa City Administration'), true);
  assert.equal(isRegionMatch('Dire Dawa', 'somali', 'Somali Regional State'), false);
  assert.equal(isRegionMatch('Gambella', 'gambela', 'Gambela Peoples’ Regional State'), true);
  assert.equal(isRegionMatch('Southwest Ethiopia Peoples’ Region', 'south-west-ethiopia', 'South West Ethiopia Peoples’ Region'), true);
});

test('region normalization removes harmless punctuation and administrative suffixes', () => {
  assert.equal(normalizeRegionKey('  Oromia Regional State  '), 'oromia');
  assert.equal(normalizeRegionKey('Benishangul-Gumuz'), 'benishangul gumuz');
});
