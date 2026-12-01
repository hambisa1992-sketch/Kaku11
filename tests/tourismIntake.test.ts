import assert from 'node:assert/strict';
import test from 'node:test';
import { isCompleteCoordinatePair, normalizeTourismName } from '../src/services/tourismIntake.ts';

test('tourism names normalize accents, punctuation and whitespace for duplicate candidates', () => {
  assert.equal(normalizeTourismName('  Harar-Jugol '), 'harar jugol');
  assert.equal(normalizeTourismName('Lalibela’s Churches'), 'lalibelas churches');
  assert.equal(normalizeTourismName('  Bale   Mountains '), 'bale mountains');
});

test('coordinate validation requires a complete in-range latitude/longitude pair', () => {
  assert.equal(isCompleteCoordinatePair(9.03, 38.74), true);
  assert.equal(isCompleteCoordinatePair(91, 38.74), false);
  assert.equal(isCompleteCoordinatePair(9.03, null), false);
  assert.equal(isCompleteCoordinatePair(undefined, undefined), false);
});
