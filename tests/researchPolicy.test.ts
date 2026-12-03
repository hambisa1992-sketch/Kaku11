import assert from 'node:assert/strict';
import test from 'node:test';
import { buildResearchPolicyInstructions } from '../src/lib/researchPolicy.ts';

test('research prompt states the actual UTC as-of date', () => {
  const policy = buildResearchPolicyInstructions('2026-12-03');
  assert.match(policy, /RESEARCH AS-OF DATE: 2026-12-03/);
  assert.match(policy, /strictly later than 2026-12-03/);
  assert.match(policy, /A date earlier than or equal to 2026-12-03 is not future-dated/);
});

test('research prompt prevents PUBLISHED from being mistaken for verified', () => {
  const policy = buildResearchPolicyInstructions('2026-12-03');
  assert.match(policy, /"PUBLISHED".*NOT as independent factual verification/);
  assert.match(policy, /reported_information.*secondary or publisher-reported information/);
  assert.match(policy, /Do not label it an "Official Announcement"/);
});

test('research prompt separates project investment estimates from macroeconomic indicators', () => {
  const policy = buildResearchPolicyInstructions('2026-12-03');
  assert.match(policy, /project-specific announced or estimated investment amounts separate from national macroeconomic indicators/);
  assert.match(policy, /limited sample, not a comprehensive landscape assessment/);
  assert.match(policy, /Do not assume two names refer to the same legal entity/);
  assert.match(policy, /Never put a one-off project estimate in a national economic-indicator table/);
});

test('research policy rejects malformed as-of dates', () => {
  assert.throws(() => buildResearchPolicyInstructions('03-12-2026'), /ISO UTC calendar date/);
  assert.throws(() => buildResearchPolicyInstructions('2026-02-30'), /ISO UTC calendar date/);
});
