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
