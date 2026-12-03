import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const packageJson = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { scripts?: Record<string, string> };

test('production startup does not run an implicit schema push', () => {
  assert.equal(packageJson.scripts?.prestart, undefined);
  assert.match(packageJson.scripts?.start || '', /tsx server\.ts/);
});

test('database schema changes use explicit Drizzle migration commands', () => {
  assert.match(packageJson.scripts?.['db:generate'] || '', /drizzle-kit generate/);
  assert.match(packageJson.scripts?.['db:migrate'] || '', /drizzle-kit migrate/);
  assert.match(packageJson.scripts?.['db:check'] || '', /drizzle-kit check/);
});

test('tourism schema migration is explicit and is not part of application startup', () => {
  const migration = readFileSync(new URL('../drizzle/20261202_tourism_destination_intake.sql', import.meta.url), 'utf8');
  assert.match(packageJson.scripts?.['db:migrate:tourism'] || '', /migrate-tourism-intake/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS tourism_destination_intake/);
  assert.match(migration, /CHECK \(\(latitude IS NULL AND longitude IS NULL\)/);
  assert.equal(packageJson.scripts?.prestart, undefined);
});


test('economic indicator history migration is additive and explicit', () => {
  const migration = readFileSync(new URL('../drizzle/20261203_economic_indicator_history.sql', import.meta.url), 'utf8');
  assert.match(packageJson.scripts?.['db:migrate:economic-indicator-history'] || '', /migrate-economic-indicator-history/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS public\\.economic_indicator_history/);
  assert.match(migration, /CREATE INDEX IF NOT EXISTS economic_indicator_history_code_captured_idx/);
  assert.doesNotMatch(migration, /\\b(DROP|TRUNCATE|DELETE FROM)\\b/i);
  assert.equal(packageJson.scripts?.prestart, undefined);
});
