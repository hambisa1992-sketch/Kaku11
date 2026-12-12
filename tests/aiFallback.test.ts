import assert from 'node:assert/strict';
import test from 'node:test';
import { aiProvider } from '../src/services/aiProvider.ts';

const withoutGeminiKey = async <T>(run: () => Promise<T>): Promise<T> => {
  const original = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    return await run();
  } finally {
    if (original === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = original;
  }
};

test('research endpoint returns a transparent evidence-only answer when Gemini is not configured', async () => {
  await withoutGeminiKey(async () => {
    const result = await aiProvider.researchEthiopia({
      question: 'What verified information is available about Ethiopia agriculture?',
      language: 'en',
      evidence: [],
      useWebGrounding: true,
    });
    assert.equal(result.providerModel, 'evidence-only-fallback');
    assert.equal(result.domainDetected, 'agriculture');
    assert.equal(result.answerClassification, 'insufficient_data');
    assert.match(result.answer, /does not mean the information does not exist/i);
    assert.equal(result.usedWebGrounding, false);
  });
});

test('evidence-only fallback preserves source links and verification labels', async () => {
  await withoutGeminiKey(async () => {
    const result = await aiProvider.researchEthiopia({
      question: 'What does KAKU know about Ethiopia health?',
      language: 'en',
      useWebGrounding: false,
      evidence: [{
        id: 11,
        title: 'Ethiopia public health report',
        summary: 'A source-reported research lead requiring editorial review.',
        domain: 'health',
        verificationStatus: 'UNVERIFIED',
        evidenceClassification: 'academic_discovery_candidate',
        sourceName: 'Test Publisher',
        sourceUrl: 'https://example.org/ethiopia-health-report',
        publishedAt: '2026-10-01',
        referencePeriod: '2025',
        region: 'Ethiopia',
      }],
    });
    assert.equal(result.providerModel, 'evidence-only-fallback');
    assert.equal(result.citations[0]?.url, 'https://example.org/ethiopia-health-report');
    assert.equal(result.citations[0]?.verificationStatus, 'UNVERIFIED');
    assert.match(result.answer, /Ethiopia public health report/);
    assert.equal(result.confidenceLabel, 'UNVERIFIED');
  });
});

test('non-AI source classifier routes infrastructure, government and agriculture leads', async () => {
  await withoutGeminiKey(async () => {
    const cases = [
      ['Ethiopia railway infrastructure development', 'infrastructure'],
      ['Ethiopia government policy and regulation', 'government'],
      ['Ethiopia agricultural crop production', 'agriculture'],
      ['Ethiopian tourism heritage destinations', 'tourism'],
      ['Ethiopian employment and cost of living', 'living'],
      ['Ethiopian cultural history and archaeology', 'discovery'],
    ] as const;
    for (const [title, expected] of cases) {
      const result = await aiProvider.classifyCollectedItem(title, title, 'Test source');
      assert.equal(result.domain, expected);
      assert.equal(result.requiresHumanReview, true);
    }
  });
});
