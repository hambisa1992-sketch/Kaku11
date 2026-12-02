// @ts-nocheck
// Legacy database integration suite: assertions assume synthetic national seed records
// that were intentionally removed by the evidence-first data governance change.
// This file is not part of test:unit; rewrite its seed-dependent scenarios before re-enabling.

import 'dotenv/config';
import assert from 'node:assert/strict';
import test from 'node:test';
import { eq } from 'drizzle-orm';
import { createPool, db } from '../src/db/index.ts';
import {
  commercialListings,
  communitySubmissions,
  domainProfiles,
  economicIndicators,
  ethiopiaRegions,
  ingestionJobs,
  knowledgeRecords,
  nationalProjectHistory,
  nationalProjects,
  sources,
  businessDirectory,
  businessBookings,
  businessRfqs,
  businessVerifications,
  businessVerificationItems,
  fraudReports,
  businessAppeals,
  businessLeads,
  marketIntelligencePrices,
  opportunityRadarLeads,
  travelItineraries,
  entities,
  knowledgeRecordVersions,
} from '../src/db/schema.ts';
import {
  createNationalMemoryRecord,
  reviseNationalMemoryRecord,
  queryNationalMemory,
  getNationalMemoryRecordWithHistory,
} from '../src/services/nationalMemory.ts';
import { getNationalCoverageIntelligence } from '../src/services/nationalCoverage.ts';
import { getCitiesDirectory, getCityDossierBySlug } from '../src/services/cityIntelligence.ts';
import { getNationalAssets } from '../src/services/nationalAssets.ts';
import { compareEthiopiaBenchmarks } from '../src/services/internationalBenchmark.ts';
import { getCompetitiveCapabilityMatrix } from '../src/services/competitiveMatrix.ts';
import { getMarketIntelligencePrices } from '../src/services/marketIntelligence.ts';
import { getOpportunityRadarLeads } from '../src/services/opportunityRadar.ts';
import { createRfq, getRfqs, addQuotationToRfq } from '../src/services/requestNetwork.ts';
import { 
  getBusinessVerification, 
  getBusinessVerificationDimensions, 
  updateVerificationDimensionItem,
  submitFraudReport,
  getFraudReports,
  resolveFraudReport,
  submitBusinessAppeal,
  getBusinessAppeals,
  resolveBusinessAppeal,
  detectDuplicateBusinesses
} from '../src/services/trustNetwork.ts';
import { 
  getBusinessWorkspaceData, 
  createBusinessLead, 
  updateLeadStage 
} from '../src/services/businessCopilot.ts';
import { generateTravelItinerary, getTravelDestinationsWithBusinesses } from '../src/services/travelCompanion.ts';
import { submitKnowledgeContribution, getKnowledgeContributions, reviewKnowledgeContribution } from '../src/services/openKnowledge.ts';
import { getRegionalCoverageAnalytics, getEthiopianPaymentProvidersAnalysis } from '../src/services/coverageStrategy.ts';
import { isSafeHttpUrl, sanitizeUntrustedText, sha256, slugify } from '../src/lib/security.ts';
import { AuthRequest, requireAuth, requireRole } from '../src/middleware/auth.ts';
import { extractRssItems, runSourceCollection, stripHtmlToText } from '../src/services/collector.ts';
import { evaluateClaimCluster, getCorroborationReport } from '../src/services/corroboration.ts';
import {
  DOMAIN_DEFINITIONS,
  getDomainIntelligenceBundle,
  getRegionDetailBySlug,
  getRegionsDirectory,
} from '../src/services/domainIntelligence.ts';
import {
  getEntityDetailBySlug,
  getEntityDirectory,
  getEthiopiaOpportunityGraph,
  normalizeAlias,
  resolveOrCreateEntity,
} from '../src/services/knowledgeGraph.ts';
import {
  retrieveCrossDomainEvidence,
  retrieveEthiopianEvidence,
  tokenizeQuery,
} from '../src/services/retrieval.ts';
import { ensureInitialSeed } from '../src/services/seedData.ts';
import {
  getDevelopmentObservatory,
  getProjectObservatoryHistory,
  updateObservatoryProjectWithHistory,
} from '../src/services/nationalObservatory.ts';
import { getJobsSkillsIntelligence } from '../src/services/jobsSkillsIntelligence.ts';
import { getPublicServices } from '../src/services/publicServices.ts';
import { getClimateResilienceIntel } from '../src/services/climateResilience.ts';

test.after(async () => {
  await createPool().end();
});

// --- Preserved Phase 1 & Phase 2 Unit Tests ---

test('isSafeHttpUrl blocks SSRF private, loopback, metadata, and non-HTTP schemes', () => {
  assert.equal(isSafeHttpUrl('https://api.worldbank.org/v2/country/ETH'), true);
  assert.equal(isSafeHttpUrl('https://www.ena.et/web/eng'), true);
  assert.equal(isSafeHttpUrl('http://127.0.0.1:3000/admin'), false);
  assert.equal(isSafeHttpUrl('http://localhost/secret'), false);
  assert.equal(isSafeHttpUrl('http://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafeHttpUrl('http://10.0.0.1/internal'), false);
  assert.equal(isSafeHttpUrl('http://192.168.1.1/router'), false);
  assert.equal(isSafeHttpUrl('http://172.16.5.4/db'), false);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('file:///etc/passwd'), false);
});

test('sanitizeUntrustedText strips script tags and normalizes whitespace', () => {
  const dirty = 'Hello <script>alert("xss")</script> Ethiopia\n\n  Economy!';
  const clean = sanitizeUntrustedText(dirty, 200);
  assert.equal(clean.includes('<script>'), false);
  assert.equal(clean.includes('Ethiopia Economy!'), true);
});

test('sha256 and slugify produce deterministic outputs for deduplication', () => {
  const h1 = sha256('Coffee|https://example.org/coffee');
  const h2 = sha256('Coffee|https://example.org/coffee');
  assert.equal(h1, h2);
  assert.equal(h1.length, 64);
  assert.equal(slugify('GERD Power Generation Update 2025!'), 'gerd-power-generation-update-2025');
});

test('stripHtmlToText removes scripts, iframes, and preserves readable excerpt', () => {
  const html =
    '<p>National Bank of Ethiopia <strong>directive</strong><script>evil()</script><iframe src="x"></iframe> issued.</p>';
  const text = stripHtmlToText(html);
  assert.equal(text, 'National Bank of Ethiopia directive issued.');
});

test('extractRssItems parses RSS 2.0, RDF, and Atom feeds, decodes entities, and filters unsafe URLs', () => {
  const rss2 = `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0"><channel>
    <item>
      <title>Ethiopia&#8217;s Coffee Exports Grow</title>
      <link>https://addisfortune.news/ethiopia-coffee</link>
      <pubDate>Wed, 25 Nov 2026 08:00:00 GMT</pubDate>
      <description><![CDATA[<p>Arabica shipments expanded in 2026.</p>]]></description>
    </item>
    <item>
      <title>Blocked SSRF Item</title>
      <link>http://127.0.0.1:8080/internal</link>
      <description>Should be dropped</description>
    </item>
  </channel></rss>`;

  const parsedRss = extractRssItems(rss2);
  assert.equal(parsedRss.length, 1);
  assert.equal(parsedRss[0].title, 'Ethiopia’s Coffee Exports Grow');
  assert.equal(parsedRss[0].link, 'https://addisfortune.news/ethiopia-coffee');
  assert.equal(parsedRss[0].excerpt, 'Arabica shipments expanded in 2026.');

  const rdf = `<?xml version="1.0"?>
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/">
    <item>
      <title>AllAfrica Ethiopia Briefing</title>
      <link>https://allafrica.com/stories/202611250001.html</link>
      <dc:date>2026-11-25T10:00:00Z</dc:date>
      <description>Regional trade update.</description>
    </item>
  </rdf:RDF>`;
  const parsedRdf = extractRssItems(rdf);
  assert.equal(parsedRdf.length, 1);
  assert.equal(parsedRdf[0].title, 'AllAfrica Ethiopia Briefing');

  const atom = `<?xml version="1.0" encoding="utf-8"?>
  <feed xmlns="http://www.w3.org/2005/Atom">
    <entry>
      <title>UN Ethiopia Humanitarian Situation</title>
      <link href="https://news.un.org/en/story/2026/11/12345" />
      <updated>2026-11-26T09:00:00Z</updated>
      <summary>Food security update for Horn of Africa.</summary>
    </entry>
  </feed>`;
  const parsedAtom = extractRssItems(atom);
  assert.equal(parsedAtom.length, 1);
  assert.equal(parsedAtom[0].link, 'https://news.un.org/en/story/2026/11/12345');
});

test('extractRssItems handles empty or non-feed markup safely', () => {
  assert.deepEqual(extractRssItems('<html><body>Not a feed</body></html>'), []);
  assert.deepEqual(extractRssItems(''), []);
});

test('tokenizeQuery strips filler stopwords and expands Amharic and Afaan Oromoo keywords', () => {
  const tokens = tokenizeQuery('What is the exact municipal water tariff in Moyale town?');
  assert.equal(tokens.includes('what'), false);
  assert.equal(tokens.includes('exact'), false);
  assert.equal(tokens.includes('moyale'), true);
  assert.equal(tokens.includes('tariff'), true);

  const amTokens = tokenizeQuery('የኢትዮጵያ ዋና ዋና የወጪ ንግድ ምርቶች');
  assert.equal(amTokens.includes('export'), true);
  assert.equal(amTokens.includes('coffee'), true);

  const omTokens = tokenizeQuery('Guddina dinagdee Itoophiyaa fi invastimantii');
  assert.equal(omTokens.includes('economy'), true);
  assert.equal(omTokens.includes('investment'), true);
});

// --- Phase 2.1 Evidence Reconciliation, Provenance, RBAC & Concurrency Tests ---

test('DB reconciliation: all published knowledge records have valid provenance and archived off-topic records are excluded from RAG', async () => {
  const all = await db.select().from(knowledgeRecords);
  const livePublished = all.filter(
    (r) => r.dataOrigin === 'live_collected' && r.reviewStatus === 'published'
  );
  const seedPublished = all.filter(
    (r) => r.dataOrigin === 'seed_reference' && r.reviewStatus === 'published'
  );

  assert.equal(livePublished.length >= 60, true);
  assert.equal(seedPublished.length, 9);

  for (const r of [...livePublished, ...seedPublished]) {
    assert.equal(isSafeHttpUrl(r.sourceUrl), true, `Invalid URL on record ${r.id}`);
    assert.equal(r.publishedAt.length >= 4, true, `Missing publishedAt on record ${r.id}`);
    assert.ok(r.collectedAt instanceof Date, `Missing collectedAt on record ${r.id}`);
    if (r.dataOrigin === 'live_collected') {
      assert.ok(r.sourceId !== null, `Live record ${r.id} missing sourceId`);
    }
  }

  // Archived Crossref noise (#71 Sexual dysfunction) must never be returned by retrieval
  const ev = await retrieveEthiopianEvidence('Sexual dysfunction treatment approaches', null, 6);
  assert.equal(
    ev.some((item) => item.title.toLowerCase().includes('sexual dysfunction')),
    false
  );
});

test('Indicator verification: IMF forecasts and ESS pending state are separated with explicit periods and units', async () => {
  const rows = await db.select().from(economicIndicators);
  const byCode = new Map(rows.map((r) => [r.code, r]));

  const wbGrowth = byCode.get('WB_GDP_GROWTH');
  assert.ok(wbGrowth);
  assert.equal(wbGrowth.dataOrigin, 'live_api');
  assert.equal(wbGrowth.verificationStatus, 'VERIFIED');
  assert.match(wbGrowth.reportingPeriod, /Annual/);

  const imfCpi = byCode.get('IMF_CPI_INFLATION');
  assert.ok(imfCpi);
  assert.equal(imfCpi.dataOrigin, 'live_api');
  assert.equal(imfCpi.verificationStatus, 'PUBLISHED');
  assert.match(imfCpi.reportingPeriod, /Forecast/);

  const ess = byCode.get('ESS_INFLATION_NOTE');
  assert.ok(ess);
  assert.equal(ess.verificationStatus, 'PENDING');
  assert.equal(ess.dataOrigin, 'seed_reference');
});

test('Project evidence audit: seed_reference projects do not claim VERIFIED current status and preserve controlled taxonomy', async () => {
  const allowedStatuses = new Set([
    'Proposed',
    'Announced',
    'Planned',
    'Under review',
    'Approved',
    'Financing secured',
    'Procurement',
    'Construction started',
    'Under construction',
    'Delayed',
    'Suspended',
    'Completed',
    'Operational',
    'Cancelled',
    'Unknown or disputed',
  ]);
  const projs = await db.select().from(nationalProjects);
  assert.equal(projs.length >= 6, true);
  for (const p of projs) {
    assert.equal(allowedStatuses.has(p.status), true);
    if (p.dataOrigin === 'seed_reference') {
      assert.notEqual(p.verificationStatus, 'VERIFIED');
    }
  }
});

test('RAG retrieval returns real evidence across English, Amharic, and Afaan Oromoo queries', async () => {
  const enExports = await retrieveEthiopianEvidence("What are Ethiopia's major exports?", null, 4);
  assert.equal(enExports.length > 0, true);
  assert.equal(enExports.some((e) => e.sourceUrl?.startsWith('https://') === true), true);

  const gerd = await retrieveEthiopianEvidence(
    'What is the current status of the Grand Ethiopian Renaissance Dam?',
    null,
    4
  );
  assert.equal(gerd.some((e) => e.title.includes('Grand Ethiopian Renaissance Dam')), true);

  const am = await retrieveEthiopianEvidence('የኢትዮጵያ ዋና ዋና የወጪ ንግድ ምርቶች ምንድን ናቸው?', null, 4);
  assert.equal(am.length > 0, true);

  const om = await retrieveEthiopianEvidence(
    'Guddina dinagdee Itoophiyaa fi dameewwan invastimantii gurguddoo ibsi.',
    null,
    4
  );
  assert.equal(om.length > 0, true);
});

test('Scheduler concurrency lock prevents overlapping collection of the same source', async () => {
  const [wb] = await db
    .select()
    .from(sources)
    .where(eq(sources.domain, 'api.worldbank.org'))
    .limit(1);
  assert.ok(wb);

  const first = runSourceCollection(wb.id, 'manual_sync');
  const second = runSourceCollection(wb.id, 'manual_sync');
  const results = await Promise.allSettled([first, second]);

  const fulfilled = results.filter((r) => r.status === 'fulfilled');
  const rejected = results.filter((r) => r.status === 'rejected');
  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);
  if (rejected[0].status === 'rejected') {
    assert.match(String(rejected[0].reason), /already in progress/i);
  }
});

test('Scheduler persistence & search sync: jobs persist in PostgreSQL and failed runs record errors', async () => {
  const jobs = await db.select().from(ingestionJobs);
  assert.equal(jobs.some((j) => j.status === 'completed'), true);
  assert.equal(jobs.some((j) => j.status === 'failed' && Boolean(j.errorMessage)), true);

  // Verify live_collected records are immediately searchable without server restart
  const liveDocs = await retrieveEthiopianEvidence('Ethiopia-Djibouti Petrolium Pipeline EIH', null, 4);
  assert.equal(liveDocs.some((d) => d.title.includes('660m')), true);
});

test('RBAC middleware enforces 401 on missing/invalid auth and 403 for public/analyst/editor privilege escalation', async () => {
  function mockRes() {
    const out: { statusCode: number; body: unknown } = { statusCode: 200, body: null };
    return {
      out,
      res: {
        status(code: number) {
          out.statusCode = code;
          return this;
        },
        json(payload: unknown) {
          out.body = payload;
          return this;
        },
      } as unknown as Parameters<typeof requireAuth>[1],
    };
  }

  // Missing bearer token -> 401
  const missing = mockRes();
  let nextCalled = false;
  await requireAuth({ headers: {} } as AuthRequest, missing.res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(missing.out.statusCode, 401);

  // Invalid / tampered Firebase token -> 401
  const badToken = mockRes();
  await requireAuth(
    { headers: { authorization: 'Bearer invalid.jwt.token' } } as AuthRequest,
    badToken.res,
    () => {
      nextCalled = true;
    }
  );
  assert.equal(badToken.out.statusCode, 401);

  // Public & analyst blocked from editorial/admin routes -> 403
  for (const role of ['public', 'analyst']) {
    const m = mockRes();
    let passed = false;
    requireRole(['admin', 'editor'])(
      {
        dbUser: {
          id: 99,
          uid: 'u99',
          email: `${role}@example.com`,
          displayName: null,
          role,
          tier: 'KAKU_PUBLIC',
          dailyQueryLimit: 25,
          queriesUsedToday: 0,
          lastQueryDate: null,
        },
      } as AuthRequest,
      m.res,
      () => {
        passed = true;
      }
    );
    assert.equal(passed, false);
    assert.equal(m.out.statusCode, 403);
  }

  // Editor allowed on editorial route, blocked on admin-only user management -> 403
  const editorEditorial = mockRes();
  let editorEditorialOk = false;
  requireRole(['admin', 'editor'])(
    {
      dbUser: {
        id: 2,
        uid: 'u2',
        email: 'editor@example.com',
        displayName: null,
        role: 'editor',
        tier: 'KAKU_PRO',
        dailyQueryLimit: 250,
        queriesUsedToday: 0,
        lastQueryDate: null,
      },
    } as AuthRequest,
    editorEditorial.res,
    () => {
      editorEditorialOk = true;
    }
  );
  assert.equal(editorEditorialOk, true);

  const editorAdminOnly = mockRes();
  let editorAdminOk = false;
  requireRole(['admin'])(
    {
      dbUser: {
        id: 2,
        uid: 'u2',
        email: 'editor@example.com',
        displayName: null,
        role: 'editor',
        tier: 'KAKU_PRO',
        dailyQueryLimit: 250,
        queriesUsedToday: 0,
        lastQueryDate: null,
      },
    } as AuthRequest,
    editorAdminOnly.res,
    () => {
      editorAdminOk = true;
    }
  );
  assert.equal(editorAdminOk, false);
  assert.equal(editorAdminOnly.out.statusCode, 403);

  // Admin allowed on admin-only routes
  const adminOkRes = mockRes();
  let adminPassed = false;
  requireRole(['admin'])(
    {
      dbUser: {
        id: 1,
        uid: 'u1',
        email: 'hambisa1992@gmail.com',
        displayName: 'Admin',
        role: 'admin',
        tier: 'KAKU_ENTERPRISE',
        dailyQueryLimit: 1000,
        queriesUsedToday: 0,
        lastQueryDate: null,
      },
    } as AuthRequest,
    adminOkRes.res,
    () => {
      adminPassed = true;
    }
  );
  assert.equal(adminPassed, true);
});

// --- Phase 3A National Knowledge Graph, Corroboration & Commercial Separation Tests ---

test('Canonical entity normalization and duplicate prevention across spellings and languages', async () => {
  await ensureInitialSeed();

  assert.equal(normalizeAlias('Addis Abeba'), 'addis ababa');
  assert.equal(normalizeAlias('Finfinne'), 'addis ababa');
  assert.equal(normalizeAlias('Awassa'), 'hawassa');
  assert.equal(normalizeAlias('Oromiyaa'), 'oromia');

  // Resolving variant names must return the existing canonical Addis Ababa entity, not create duplicates
  const byAbeba = await resolveOrCreateEntity({
    name: 'Addis Abeba',
    entityType: 'location',
    primaryDomain: 'discovery',
    summary: 'Duplicate check variant',
  });
  assert.equal(byAbeba.created, false);
  assert.equal(byAbeba.entity.canonicalId, 'eth:location:addis-ababa');

  const byFinfinne = await resolveOrCreateEntity({
    name: 'Finfinne',
    entityType: 'location',
    primaryDomain: 'discovery',
    summary: 'Oromo name check',
  });
  assert.equal(byFinfinne.created, false);
  assert.equal(byFinfinne.entity.canonicalId, 'eth:location:addis-ababa');

  const byAmharic = await resolveOrCreateEntity({
    name: 'አዲስ አበባ',
    entityType: 'location',
    primaryDomain: 'discovery',
    summary: 'Amharic name check',
  });
  assert.equal(byAmharic.created, false);
  assert.equal(byAmharic.entity.canonicalId, 'eth:location:addis-ababa');
});

test('Entity directory supports multilingual alias search and full graph dossier retrieval', async () => {
  await ensureInitialSeed();

  const fullDir = await getEntityDirectory({});
  assert.equal(fullDir.entities.length >= 34, true);
  assert.equal(fullDir.totalLinks >= 25, true);
  assert.equal(fullDir.totalAliases >= 50, true);

  const finfinneSearch = await getEntityDirectory({ q: 'Finfinne' });
  assert.equal(
    finfinneSearch.entities.some((e) => e.canonicalId === 'eth:location:addis-ababa'),
    true
  );

  const amharicCoffeeSearch = await getEntityDirectory({ q: 'ቡና' });
  assert.equal(
    amharicCoffeeSearch.entities.some((e) => e.canonicalId === 'eth:commodity:arabica-coffee'),
    true
  );

  const coffeeDetail = await getEntityDetailBySlug('ethiopian-arabica-coffee');
  assert.ok(coffeeDetail);
  assert.equal(coffeeDetail.connections.length >= 8, true);
  assert.equal(coffeeDetail.aliases.some((a) => a.alias === 'Buna'), true);
});

test('Cross-domain RAG retrieval traverses canonical entities and graph relationships for coffee exports', async () => {
  await ensureInitialSeed();

  const graphRes = await retrieveCrossDomainEvidence(
    'How do Ethiopian Arabica coffee exports connect Oromia, Sidama, ECTA, Modjo Dry Port, and NBE FX policy?',
    null,
    8
  );

  assert.equal(
    graphRes.matchedEntities.some((e) => e.name === 'Ethiopian Arabica Coffee'),
    true
  );
  assert.equal(graphRes.graphRelationships.length >= 4, true);
  assert.equal(graphRes.evidence.length >= 3, true);

  const coveredDomains = new Set(graphRes.evidence.map((e) => e.domain));
  assert.equal(coveredDomains.size >= 2, true);
});

test('Corroboration engine deduplicates wire/press-release echoes, flags disputes, and detects outdated sources', async () => {
  await ensureInitialSeed();

  // 3 articles repeating the same press release originEventSignature = 1 independent origin (PUBLISHED, not CORROBORATED)
  const echoCluster = evaluateClaimCluster(
    'echo-test',
    [
      {
        claimKey: 'echo-test',
        claim: 'Test announcement echoed across three outlets.',
        stance: 'supports',
        sourcePublisher: 'Outlet A',
        sourceCategory: 'official_ethiopian',
        originEventSignature: 'shared-press-release-2026-10',
        sourceUrl: 'https://example.org/a',
        excerpt: 'Official release excerpt.',
        publishedDate: '2026-10-15',
      },
      {
        claimKey: 'echo-test',
        claim: 'Test announcement echoed across three outlets.',
        stance: 'supports',
        sourcePublisher: 'Outlet B',
        sourceCategory: 'independent_ethiopian',
        originEventSignature: 'shared-press-release-2026-10',
        sourceUrl: 'https://example.org/b',
        excerpt: 'Syndicated copy.',
        publishedDate: '2026-10-16',
      },
      {
        claimKey: 'echo-test',
        claim: 'Test announcement echoed across three outlets.',
        stance: 'supports',
        sourcePublisher: 'Outlet C',
        sourceCategory: 'international_media',
        originEventSignature: 'shared-press-release-2026-10',
        sourceUrl: 'https://example.org/c',
        excerpt: 'Wire pickup.',
        publishedDate: '2026-10-17',
      },
    ],
    new Date('2026-11-27T00:00:00Z')
  );
  assert.equal(echoCluster.independentOriginCount, 1);
  assert.equal(echoCluster.echoDuplicatesDetected, 2);
  assert.equal(echoCluster.verdict, 'PUBLISHED');

  // Conflicting sources -> DISPUTED
  const conflictCluster = evaluateClaimCluster(
    'conflict-test',
    [
      {
        claimKey: 'conflict-test',
        claim: 'Policy impact claim.',
        stance: 'supports',
        sourcePublisher: 'Official Ministry',
        sourceCategory: 'official_ethiopian',
        originEventSignature: 'official-2026',
        sourceUrl: 'https://example.gov.et/1',
        excerpt: 'Supports policy target.',
        publishedDate: '2026-09-01',
      },
      {
        claimKey: 'conflict-test',
        claim: 'Policy impact claim.',
        stance: 'disputes',
        sourcePublisher: 'Independent Journal',
        sourceCategory: 'independent_ethiopian',
        originEventSignature: 'indep-2026',
        sourceUrl: 'https://example.com/2',
        excerpt: 'Reports divergence from official projection.',
        publishedDate: '2026-09-15',
      },
    ],
    new Date('2026-11-27T00:00:00Z')
  );
  assert.equal(conflictCluster.verdict, 'DISPUTED');
  assert.equal(conflictCluster.hasConflict, true);

  // Stale sources (> 540 days old) -> OUTDATED
  const staleCluster = evaluateClaimCluster(
    'stale-test',
    [
      {
        claimKey: 'stale-test',
        claim: 'Historical 2022 bulletin.',
        stance: 'supports',
        sourcePublisher: 'Archive Source',
        sourceCategory: 'international_org',
        originEventSignature: 'archive-2022',
        sourceUrl: 'https://example.org/2022',
        excerpt: 'Old figure.',
        publishedDate: '2022-01-15',
      },
    ],
    new Date('2026-11-27T00:00:00Z')
  );
  assert.equal(staleCluster.verdict, 'OUTDATED');
  assert.equal(staleCluster.isOutdated, true);

  // DB baseline corroboration report includes DISPUTED FX reform cluster and VERIFIED/CORROBORATED coffee leadership
  const liveClusters = await getCorroborationReport();
  assert.equal(liveClusters.some((c) => c.claimKey === 'eth-fx-reform-2024-impact' && c.verdict === 'DISPUTED'), true);
  assert.equal(liveClusters.some((c) => c.claimKey === 'eth-coffee-export-leadership'), true);
});

test('Commercial listings remain strictly isolated from factual RAG evidence retrieval', async () => {
  await ensureInitialSeed();

  const listings = await db.select().from(commercialListings);
  assert.equal(listings.length >= 4, true);
  const sponsored = listings.find((l) => l.isSponsored);
  assert.ok(sponsored);

  // Querying exact sponsored listing title must NOT surface the commercial_listings row inside factual RAG evidence
  const ev = await retrieveCrossDomainEvidence(
    'Ethiopian Highlands & Rift Valley Eco-Hospitality Showcase',
    null,
    8
  );
  assert.equal(
    ev.evidence.some((item) => item.title.includes('Eco-Hospitality Showcase')),
    false
  );
});

// --- Phase 3B 12-Domain Experiences, 14-Region Hierarchy & Editorial Submissions Tests ---

test('Phase 3B seeds all 14 Ethiopian regions and chartered cities with transparent coverage gaps', async () => {
  await ensureInitialSeed();

  const dir = await getRegionsDirectory();
  assert.equal(dir.regions.length, 14);
  assert.equal(dir.regions.filter((r) => r.status === 'regional_state').length, 12);
  assert.equal(dir.regions.filter((r) => r.status === 'chartered_city').length, 2);

  for (const reg of dir.regions) {
    assert.ok(reg.capital.length > 1);
    assert.ok(reg.majorZones.length > 0, `Missing zones on ${reg.name}`);
    assert.ok(reg.majorTowns.length > 0, `Missing towns on ${reg.name}`);
    assert.ok(reg.languagesSpoken.length > 0, `Missing languages on ${reg.name}`);
    assert.ok(['well_covered', 'partial', 'limited'].includes(reg.coverageStatus));
    assert.ok(reg.dataGapsNote.length > 10, `Missing dataGapsNote on ${reg.name}`);
    assert.equal(isSafeHttpUrl(reg.sourceUrl), true);
  }

  const oromia = await getRegionDetailBySlug('oromia');
  assert.ok(oromia);
  assert.equal(oromia.region.capital, 'Addis Ababa / Adama (Administrative & Regional Hubs)');
  assert.equal(oromia.profiles.length >= 6, true);
});

test('Phase 3B supports all 12 domain intelligence bundles and multi-destination Oromia tourism coverage', async () => {
  await ensureInitialSeed();

  assert.equal(DOMAIN_DEFINITIONS.length, 12);
  const expectedDomains = [
    'discovery',
    'tourism',
    'economy',
    'business',
    'investment',
    'education',
    'health',
    'living',
    'news',
    'infrastructure',
    'government',
    'agriculture',
  ];

  for (const d of expectedDomains) {
    const bundle = await getDomainIntelligenceBundle(d);
    assert.equal(bundle.definition.id, d);
    assert.equal(bundle.profiles.length >= 1, true, `Expected structured profiles for domain ${d}`);
  }

  const tourism = await getDomainIntelligenceBundle('tourism');
  assert.ok(tourism.definition.disclaimer);
  const oromiaDestinations = tourism.profiles.filter((p) => p.region === 'Oromia');
  assert.equal(oromiaDestinations.length >= 6, true);
  for (const requiredSite of ['Bale Mountains', 'Sof Omar', 'Bishoftu', 'Langano', 'Jimma', 'Wenchi']) {
    assert.equal(
      oromiaDestinations.some((p) => p.title.includes(requiredSite)),
      true,
      `Missing Oromia destination: ${requiredSite}`
    );
  }

  const health = await getDomainIntelligenceBundle('health');
  assert.match(health.definition.disclaimer || '', /never provides clinical diagnosis/i);

  const investment = await getDomainIntelligenceBundle('investment');
  assert.match(investment.definition.disclaimer || '', /do not constitute legal counsel/i);
});

test('Phase 3B RAG retrieval grounds answers in domainProfiles and ethiopiaRegions', async () => {
  await ensureInitialSeed();

  const sofOmar = await retrieveCrossDomainEvidence(
    'Where are Sof Omar Caves and Bale Mountains National Park located in Oromia?',
    null,
    6
  );
  assert.equal(
    sofOmar.evidence.some((e) => e.title.includes('Sof Omar') || e.title.includes('Bale Mountains')),
    true
  );

  const scripts = await retrieveCrossDomainEvidence(
    'Explain Ge’ez Fidel script and Qubee Afaan Oromoo orthography in Ethiopia.',
    null,
    6
  );
  assert.equal(
    scripts.evidence.some((e) => e.domain === 'discovery' && /language|script|ge.?ez|qubee/i.test(`${e.title} ${e.summary}`)),
    true
  );

  const healthEv = await retrieveCrossDomainEvidence(
    'How does Ethiopia structure its three-tier healthcare system and EPHI?',
    null,
    6
  );
  assert.equal(
    healthEv.evidence.some((e) => e.domain === 'health'),
    true
  );
});

test('Phase 3B community_submissions defaults to pending_review and enforces safe storage', async () => {
  const [inserted] = await db
    .insert(communitySubmissions)
    .values({
      submissionType: 'tourism_destination',
      domain: 'tourism',
      region: 'Oromia',
      title: 'Test Verification Entry — Delete After Test',
      organizationName: 'Test Org',
      summary: 'Automated verification test checking pending_review default state.',
      sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
      submitterName: 'QA Auditor',
      submitterEmail: 'qa@example.org',
      status: 'pending_review',
    })
    .returning();

  assert.equal(inserted.status, 'pending_review');
  const rows = await db
    .select()
    .from(domainProfiles)
    .where(eq(domainProfiles.slug, 'tourism-oromia-sof-omar-caves'));
  assert.equal(rows.length, 1);

  await db.delete(communitySubmissions).where(eq(communitySubmissions.id, inserted.id));
});

// --- Phase 3C: Trust, Marketplace Intelligence & Opportunity Network Tests ---

test('Phase 3C Competitive Matrix contains verified Ethiopian platforms and international benchmarks', () => {
  const matrix = getCompetitiveCapabilityMatrix();
  assert.ok(matrix.length >= 7);
  const seba = matrix.find((m) => m.platformName === 'SEBA Ethiopia');
  assert.ok(seba);
  assert.equal(seba.type, 'ethiopian_local');
  assert.equal(seba.aiNaturalLanguageSearch, false);

  const kaku = matrix.find((m) => m.platformName.includes('KAKU Ethiopia'));
  assert.ok(kaku);
  assert.equal(kaku.trustVerificationNetwork, true);
  assert.equal(kaku.requestForQuotationEngine, true);
  assert.equal(kaku.opportunityRadar, true);
});

test('Phase 3C Trust Network supports 10 distinct verification dimensions with audit history', async () => {
  const dims = await getBusinessVerificationDimensions(1);
  assert.equal(dims.length, 10);
  const identityDim = dims.find((d) => d.dimension === 'business_identity');
  assert.ok(identityDim);
  assert.ok(identityDim.verificationMethod);
  assert.ok(identityDim.evidenceReference);

  // Update a dimension and test audit trail logging
  const updated = await updateVerificationDimensionItem(identityDim.id, {
    status: 'verified',
    reviewNotes: 'Audit cross-checked against Ministry of Trade central database.',
    reviewedBy: 'Chief Auditor'
  });
  assert.equal(updated.status, 'verified');
  assert.equal(updated.reviewedBy, 'Chief Auditor');
  const history = updated.auditHistory as Array<any>;
  assert.ok(history.length >= 1);
});

test('Phase 3C Trust Network prevents self-verification and duplicate listings', async () => {
  // Test duplicate detection
  const duplicates = await detectDuplicateBusinesses('Skylight Hotel Addis Ababa', '+251 11 681 8181', 'Addis Ababa');
  assert.ok(duplicates.length >= 1);
  assert.equal(duplicates[0].name, 'Skylight Hotel Addis Ababa');
});

test('Phase 3C Fraud & Safety and Business Appeal workflows record and resolve issues', async () => {
  // Submit fraud report
  const report = await submitFraudReport({
    targetType: 'business',
    targetId: '1',
    reportType: 'duplicate_listing',
    reporterEmail: 'auditor@kaku.et',
    description: 'Automated test fraud report checking resolution lifecycle.',
  });
  assert.equal(report.status, 'pending_moderation');

  // Resolve fraud report
  const resolvedReport = await resolveFraudReport(report.id, {
    status: 'dismissed',
    moderatorNotes: 'Verified unique registration certificate.',
    reviewedBy: 'Trust Moderator'
  });
  assert.equal(resolvedReport.status, 'dismissed');

  // Submit and resolve business appeal
  const appeal = await submitBusinessAppeal({
    businessId: 1,
    appealReason: 'Routine annual re-verification audit submission',
    justification: 'Renewed operating trade license submitted for 2026/2027 fiscal cycle.',
  });
  assert.equal(appeal.status, 'submitted');

  const resolvedAppeal = await resolveBusinessAppeal(appeal.id, {
    status: 'approved',
    reviewerNotes: 'Official trade license verified with regional bureau.',
    reviewedBy: 'Senior Auditor'
  });
  assert.equal(resolvedAppeal.status, 'approved');

  // Clean up
  await db.delete(fraudReports).where(eq(fraudReports.id, report.id));
  await db.delete(businessAppeals).where(eq(businessAppeals.id, appeal.id));
});

test('Phase 3C Request Network supports buyer RFQ creation and supplier quotation submissions', async () => {
  const rfq = await createRfq({
    buyerName: 'Habesha Construction PLC',
    buyerEmail: 'procurement@habeshaconstruction.et',
    buyerPhone: '+251 911 234567',
    category: 'Construction Materials',
    title: 'Supply of 500 Quintals Portland Cement to Hawassa',
    requirements: 'Grade 42.5R Portland cement delivered to Hawassa industrial park phase 2 site.',
    budget: '600,000 ETB',
    deliveryLocation: 'Hawassa, Sidama Region',
    deadline: '2026-12-15'
  });

  assert.equal(rfq.status, 'open');
  assert.equal(rfq.category, 'Construction Materials');

  const [supplier] = await db.insert(businessDirectory).values({
    slug: `test-national-cement-distributor-${Date.now()}`,
    name: 'National Cement Distributor',
    category: 'Construction Materials',
    region: 'Sidama',
    cityTown: 'Hawassa',
    address: 'Test supplier address',
    latitude: 7.05,
    longitude: 38.47,
    summary: 'Temporary supplier record for the RFQ service test.',
    description: 'Temporary supplier record for the RFQ service test.',
    servicesOffered: ['Cement supply'],
    contactPhone: '+251900000001',
    lastVerifiedAt: '2026-12-01',
  }).returning();

  // Supplier submits quotation; supplier identity and verification are server-derived.
  const updatedRfq = await addQuotationToRfq(rfq.id, {
    supplierId: supplier.id,
    price: '575,000 ETB',
    quantity: '500 Quintals',
    specifications: 'Standard Grade 42.5R in 50kg moisture-resistant bags',
    deliveryTerms: 'FOB Destination unloading included within 7 working days',
    warranty: 'Manufacturer quality certificate included',
    validityPeriod: '14 calendar days',
  });

  assert.equal(updatedRfq.status, 'matched');
  assert.equal((updatedRfq.quotations as Array<any>).length, 1);
  assert.equal((updatedRfq.quotations as Array<any>)[0].supplierName, 'National Cement Distributor');

  // Clean up
  await db.delete(businessRfqs).where(eq(businessRfqs.id, rfq.id));
  await db.delete(businessDirectory).where(eq(businessDirectory.id, supplier.id));
});

test('Phase 3C Live Market Intelligence isolates data types with dated evidence', async () => {
  const prices = await getMarketIntelligencePrices();
  assert.ok(prices.length >= 4);
  
  // Verify data provenance
  for (const p of prices) {
    assert.ok(p.itemName);
    assert.ok(p.priceValue > 0);
    assert.ok(p.currency);
    assert.ok(p.sourceType);
    assert.ok(p.observedDate);
    assert.ok(p.evidenceNotes);
  }

  const coffee = prices.find((p) => p.itemName.includes('Coffee'));
  assert.ok(coffee);
  assert.equal(coffee.sourceType, 'official_stats');
});

test('Phase 3C Travel Companion builds multi-day regional itinerary with real connected businesses', async () => {
  const result = await generateTravelItinerary({
    days: 5,
    profile: 'culture_nature',
    regionsOfInterest: ['Addis Ababa', 'Amhara Region']
  });

  assert.ok(result.itinerary);
  assert.equal(result.itinerary.durationDays, 5);
  assert.equal(result.routeDetails.length, 5);
  assert.ok(result.connectedBusinesses.length > 0);
  assert.match(result.integrityNotice, /Booking Integrity Notice/i);

  // Clean up itinerary
  await db.delete(travelItineraries).where(eq(travelItineraries.id, result.itinerary.id));
});

test('Phase 3C Opportunity Radar computes cross-domain investment intelligence with risks and evidence', async () => {
  const leads = await getOpportunityRadarLeads();
  assert.ok(leads.length >= 2);

  for (const lead of leads) {
    assert.ok(lead.sector);
    assert.ok(lead.region);
    assert.ok(lead.title);
    assert.ok(lead.confidenceScore >= 70);
    assert.ok(lead.evidence.length > 0);
    assert.ok(lead.risks.length > 0);
    assert.ok(lead.recommendedVerificationSteps.length > 0);
  }
});

test('Phase 3C Business Copilot provides role-scoped lead pipeline tracking and recorded analytics', async () => {
  const [workspaceBusiness] = await db.insert(businessDirectory).values({
    slug: `test-business-copilot-${Date.now()}`,
    name: 'Temporary Business Copilot Test',
    category: 'hospitality',
    region: 'Addis Ababa',
    cityTown: 'Addis Ababa',
    address: 'Test workspace address',
    latitude: 9.01,
    longitude: 38.76,
    summary: 'Temporary business record for workspace authorization tests.',
    description: 'Temporary business record for workspace authorization tests.',
    servicesOffered: ['Conference booking'],
    contactPhone: '+251900000002',
    ownerUid: 'workspace-test-owner',
    lastVerifiedAt: '2026-12-01',
  }).returning();

  const workspace = await getBusinessWorkspaceData(workspaceBusiness.id, 'workspace-test-owner');
  assert.ok(workspace.business);
  assert.equal(workspace.role, 'business_owner');
  assert.ok(workspace.analytics);
  assert.ok(workspace.analytics.listingViews > 0);
  assert.ok(typeof workspace.analytics.conversionRate === 'number');

  // Create lead in the authorized workspace
  const lead = await createBusinessLead({
    businessId: workspaceBusiness.id,
    contactName: 'African Union Delegation Lead',
    contactEmail: 'protocol@au.int',
    contactPhone: '+251 11 551 7700',
    serviceRequested: 'Executive Suite Conference Booking (15 delegates)',
    estimatedValue: '350,000 ETB'
  });

  assert.equal(lead.stage, 'new_lead');

  // Advance lead stage to negotiation
  const updatedLead = await updateLeadStage(lead.id, 'negotiation', 'Contract draft sent', 'Sales Director');
  assert.equal(updatedLead.stage, 'negotiation');
  assert.equal((updatedLead.activityHistory as Array<any>).length, 2);

  // Clean up lead
  await db.delete(businessLeads).where(eq(businessLeads.id, lead.id));
  await db.delete(businessDirectory).where(eq(businessDirectory.id, workspaceBusiness.id));
});

test('Phase 3C Open Knowledge Contribution Network records submissions with rights notice', async () => {
  const item = await submitKnowledgeContribution({
    submissionType: 'research_paper',
    domain: 'agriculture',
    region: 'Oromia Region',
    title: 'Soil Nutrient Mapping in Western Oromia Highland Zones',
    organizationName: 'Haramaya University',
    summary: 'Empirical soil testing results across 20 Woredas showing potassium and nitrogen variance.',
    submitterName: 'Dr. Tadesse Lemma',
    submitterEmail: 'tadesse@haramaya.edu.et',
    contentRightsNotice: 'CC-BY-4.0 Academic Open Access'
  });

  assert.equal(item.status, 'pending_review');
  assert.match(item.reviewerNotes || '', /CC-BY-4.0/);

  // Review contribution
  const reviewed = await reviewKnowledgeContribution(item.id, {
    status: 'approved',
    reviewerNotes: 'Validated against Haramaya University repository.',
    reviewedBy: 'Editor-in-Chief'
  });

  assert.equal(reviewed.status, 'approved');

  // Clean up
  await db.delete(communitySubmissions).where(eq(communitySubmissions.id, item.id));
});

test('Phase 3C Coverage Strategy analyzes regional hierarchy and evaluates Ethiopian payment providers', async () => {
  const coverage = await getRegionalCoverageAnalytics();
  assert.ok(coverage.totalBusinesses >= 16);
  assert.ok(coverage.byRegion.length >= 10);
  assert.ok(coverage.missingGaps.length > 0);

  const payments = getEthiopianPaymentProvidersAnalysis();
  assert.ok(payments.length >= 4);
  const telebirr = payments.find((p) => p.providerName.includes('Telebirr'));
  assert.ok(telebirr);
  assert.ok(telebirr.userBase.includes('47M+'));
  assert.ok(telebirr.merchantRequirements.length > 0);

  const cbe = payments.find((p) => p.providerName.includes('CBE Birr'));
  assert.ok(cbe);
  assert.ok(cbe.settlementTime);
});

// --- Phase 3D: National Memory, Coverage, Cities, National Assets, Benchmarking & AI Grounding Tests ---

test('Phase 3D Priority 1: National Memory enforces duplicate detection, eventDate/publishedAt separation, and immutable revision history', async () => {
  await ensureInitialSeed();

  const createdRes = await createNationalMemoryRecord({
    title: 'Phase 3D Automated Test Directive — Temporary Memory Entry',
    summary: 'Verifies eventDate vs publishedAt separation, duplicate contentHash guard, and versioned audit trail.',
    content: 'Full temporary directive payload for Phase 3D verification testing.',
    domain: 'government',
    recordType: 'official_announcement',
    verificationStatus: 'PUBLISHED',
    region: 'National',
    issuingInstitution: 'National Bank of Ethiopia',
    sourceName: 'National Bank of Ethiopia',
    sourceUrl: 'https://nbe.gov.et/test-phase3d-directive',
    publishedAt: '2026-11-28',
    eventDate: '2026-11-20',
    actorEmail: 'auditor@kaku.et',
  });

  assert.equal(createdRes.duplicateDetected, false);
  assert.equal(createdRes.record.eventDate, '2026-11-20');
  assert.equal(createdRes.record.publishedAt, '2026-11-28');
  assert.equal(createdRes.record.versionNumber, 1);

  try {
    // Duplicate contentHash guard
    const dupRes = await createNationalMemoryRecord({
      title: 'Phase 3D Automated Test Directive — Temporary Memory Entry',
      summary: 'Duplicate check',
      content: 'Duplicate check',
      domain: 'government',
      recordType: 'official_announcement',
      verificationStatus: 'PUBLISHED',
      region: 'National',
      sourceName: 'National Bank of Ethiopia',
      sourceUrl: 'https://nbe.gov.et/test-phase3d-directive',
      publishedAt: '2026-11-28',
      actorEmail: 'auditor@kaku.et',
    });
    assert.equal(dupRes.duplicateDetected, true);
    assert.equal(dupRes.record.id, createdRes.record.id);

    // Immutable revision history: v1 preserved alongside v2
    const revised = await reviseNationalMemoryRecord(
      createdRes.record.id,
      {
        summary: 'Corrected summary preserving v1 snapshot.',
        verificationStatus: 'CORROBORATED',
        implementationStatus: 'enacted',
        changeType: 'source_corroboration',
        changeReason: 'Corroborated in automated Phase 3D regression test.',
      },
      'editor@kaku.et'
    );
    assert.equal(revised.record.versionNumber, 2);
    assert.equal(revised.version.versionNumber, 2);

    const history = await getNationalMemoryRecordWithHistory(createdRes.record.id);
    assert.ok(history);
    assert.equal(history.versions.length, 2);
    assert.equal(history.versions.some((v) => v.versionNumber === 1 && v.verificationStatus === 'PUBLISHED'), true);
    assert.equal(history.versions.some((v) => v.versionNumber === 2 && v.verificationStatus === 'CORROBORATED'), true);

    const queried = await queryNationalMemory({ q: 'Phase 3D Automated Test Directive' });
    assert.equal(queried.records.some((r) => r.id === createdRes.record.id), true);
  } finally {
    await db.delete(knowledgeRecordVersions).where(eq(knowledgeRecordVersions.knowledgeRecordId, createdRes.record.id));
    await db.delete(knowledgeRecords).where(eq(knowledgeRecords.id, createdRes.record.id));
  }
});

test('Phase 3D Priority 2: National Knowledge Coverage tracks all 14 regions, 17+ sectors, institutions, and non-existence principle', async () => {
  await ensureInitialSeed();

  const coverage = await getNationalCoverageIntelligence();
  assert.equal(coverage.summary.regionsTracked, 14);
  assert.equal(coverage.regionCoverage.length, 14);
  assert.equal(coverage.summary.sectorsTracked >= 17, true);
  assert.equal(coverage.sectorCoverage.length >= 17, true);
  assert.equal(coverage.federalInstitutions.length > 0, true);
  assert.match(coverage.nonExistencePrinciple, /never non-existence/i);

  for (const reg of coverage.regionCoverage) {
    assert.ok(['high', 'moderate', 'partial', 'sparse'].includes(reg.computedConfidence));
    assert.ok(Array.isArray(reg.missingDataSignals));
  }
});

test('Phase 3D Priority 3: News items cannot auto-promote to VERIFIED or verified_fact on ingestion/creation', async () => {
  await ensureInitialSeed();

  const newsRes = await createNationalMemoryRecord({
    title: 'Phase 3D Temporary News Item Isolation Test',
    summary: 'Media report claiming a policy target without multi-source official verification.',
    content: 'Temporary news item body for verification isolation test.',
    domain: 'news',
    recordType: 'news',
    verificationStatus: 'VERIFIED',
    evidenceClassification: 'verified_fact',
    region: 'National',
    sourceName: 'Test Media Outlet',
    sourceUrl: 'https://addisfortune.news/phase3d-news-isolation-test',
    publishedAt: '2026-11-28',
    actorEmail: 'collector@kaku.et',
  });

  try {
    assert.equal(newsRes.record.verificationStatus, 'PUBLISHED');
    assert.notEqual(newsRes.record.verificationStatus, 'VERIFIED');
    assert.equal(newsRes.record.evidenceClassification, 'reported_information');
  } finally {
    await db.delete(knowledgeRecordVersions).where(eq(knowledgeRecordVersions.knowledgeRecordId, newsRes.record.id));
    await db.delete(knowledgeRecords).where(eq(knowledgeRecords.id, newsRes.record.id));
  }
});

test('Phase 3D Priority 4: City Intelligence enriches canonical Knowledge Graph cities without duplicating entities and tracks dated transformation milestones', async () => {
  await ensureInitialSeed();

  const dir = await getCitiesDirectory();
  assert.equal(dir.totalCities, 13);
  assert.equal(dir.withTransformationMilestones >= 8, true);

  const addisDossier = await getCityDossierBySlug('addis-ababa');
  assert.ok(addisDossier);
  assert.equal(addisDossier.entity.canonicalId, 'eth:location:addis-ababa');
  assert.equal(addisDossier.profile.populationCensus2007, 2739551);
  assert.match(addisDossier.profile.populationReferenceNote, /2007/);
  assert.ok(addisDossier.profile.missingDataNote.length > 10);
  assert.equal(addisDossier.milestones.length >= 2, true);
  assert.ok(addisDossier.milestones[0].baselineDate);
  assert.ok(addisDossier.milestones[0].currentDate);

  // Confirm no duplicate Addis Ababa canonical entity was created
  const addisEntities = await db
    .select()
    .from(entities)
    .where(eq(entities.canonicalId, 'eth:location:addis-ababa'));
  assert.equal(addisEntities.length, 1);
});

test('Phase 3D Priority 5: National Asset Intelligence distinguishes operational, under_construction, planned, proposed, and potential_opportunity assets', async () => {
  await ensureInitialSeed();

  const res = await getNationalAssets();
  assert.equal(res.statusSummary.total >= 15, true);
  assert.ok(res.statusSummary.operational >= 5);
  assert.ok(res.statusSummary.under_construction >= 2);
  assert.ok(res.statusSummary.planned >= 1);
  assert.ok(res.statusSummary.proposed >= 1);
  assert.ok(res.statusSummary.potential_opportunity >= 1);

  const bishoftu = res.assets.find((a) => a.slug === 'asset-bishoftu-greenfield-airport');
  assert.ok(bishoftu);
  assert.equal(bishoftu.operationalStatus, 'planned');

  const opportunity = res.assets.find((a) => a.slug === 'asset-rift-valley-cold-chain-opportunity');
  assert.ok(opportunity);
  assert.equal(opportunity.operationalStatus, 'potential_opportunity');
});

test('Phase 3D Priority 6: International Benchmarking compares Ethiopia with peers by compatibilityGroup + unit and leaves unverified data explicitly null', async () => {
  await ensureInitialSeed();

  const bench = await compareEthiopiaBenchmarks({
    countries: ['KEN', 'RWA', 'GHA', 'MAR', 'VNM'],
  });
  assert.equal(bench.topics.length, 7);
  assert.equal(bench.comparisons.length, 7);

  const electricity = bench.comparisons.find((c) => c.indicatorCode === 'EG.ELC.ACCS.ZS');
  assert.ok(electricity);
  assert.equal(electricity.ethiopiaBaseline?.countryCode, 'ETH');
  assert.equal(typeof electricity.ethiopiaBaseline?.numericValue, 'number');
  assert.equal(electricity.rows.some((r) => r.countryCode === 'KEN'), true);

  const literacy = bench.comparisons.find((c) => c.indicatorCode === 'SE.ADT.LITR.ZS');
  assert.ok(literacy);
  assert.equal(literacy.ethiopiaBaseline?.numericValue, null);
  assert.ok(literacy.ethiopiaBaseline?.missingReason);
  assert.equal(literacy.warnings.length >= 1, true);
});

test('Phase 3D RAG Grounding: Cross-domain retrieval surfaces city transformation, national assets, international benchmarks, evidence counts, and coverage gaps', async () => {
  await ensureInitialSeed();

  const cityRes = await retrieveCrossDomainEvidence('How is Addis Ababa changing with urban corridor development and Entoto Park?', null, 8);
  assert.equal(
    cityRes.evidence.some((e) => e.title.includes('Addis Ababa City Intelligence')),
    true
  );
  assert.ok(Object.keys(cityRes.evidenceClassificationCounts).length >= 1);

  const benchRes = await retrieveCrossDomainEvidence('Compare Ethiopia electricity access against Kenya and Rwanda benchmarks', null, 8);
  assert.equal(
    benchRes.evidence.some((e) => e.title.includes('International Benchmark (EG.ELC.ACCS.ZS)')),
    true
  );
});

// --- Phase 3D Addendum: National Development & Opportunity Intelligence Tests ---

test('Phase 3D Addendum 1: National Development Observatory tracks full lifecycle and immutable project history', async () => {
  await ensureInitialSeed();

  const obs = await getDevelopmentObservatory();
  assert.equal(obs.projects.length >= 11, true);
  assert.ok(obs.lifecycleSummary.announcedOrPlanned >= 2);
  assert.ok(obs.lifecycleSummary.underConstruction >= 1);
  assert.ok(obs.lifecycleSummary.operationalOrCompleted >= 3);
  assert.ok(obs.lifecycleSummary.delayedOrSuspended >= 2);
  assert.match(obs.announcementVsCompletionNotice, /separates official announcements/i);

  const statuses = new Set(obs.projects.map((p) => p.status));
  assert.equal(statuses.has('Planned'), true);
  assert.equal(statuses.has('Delayed'), true);
  assert.equal(statuses.has('Completed'), true);
  assert.equal(statuses.has('Suspended'), true);
  assert.equal(statuses.has('Operational'), true);

  // Test immutable project change history on a temporary isolated project row
  const [tempProject] = await db
    .insert(nationalProjects)
    .values({
      slug: `phase3d-addendum-temp-observatory-${Date.now()}`,
      name: 'Temporary Phase 3D Observatory Project',
      description: 'Temporary project to verify immutable change history.',
      sector: 'energy',
      region: 'Oromia',
      locationName: 'Test Site',
      latitude: 9.0,
      longitude: 38.7,
      responsibleOrg: 'EEP',
      announcedDate: '2026-01-01',
      status: 'Planned',
      completionSummary: 'Initial planned baseline.',
      expectedBenefits: 'Testing.',
      verificationStatus: 'PUBLISHED',
      dataOrigin: 'editorial_curated',
      lastVerifiedAt: '2026-11-28',
    })
    .returning();

  try {
    const updated = await updateObservatoryProjectWithHistory(
      tempProject.id,
      {
        status: 'Delayed',
        verificationStatus: 'CORROBORATED',
        completionSummary: 'Commissioning delayed pending substation tie-in.',
        reportedOutcomes: 'Civil foundations completed.',
        verifiedResults: 'Grid tie-in delayed.',
        policyAlignment: 'National Energy Master Plan',
        changeReason: 'Automated test lifecycle transition.',
        sourceUrl: 'https://www.ena.et/web/eng',
      },
      'auditor@kaku.et'
    );
    assert.ok(updated);
    assert.equal(updated.project.status, 'Delayed');
    assert.equal(updated.historyEntry.previousStatus, 'Planned');
    assert.equal(updated.historyEntry.newStatus, 'Delayed');

    const hist = await getProjectObservatoryHistory(tempProject.id);
    assert.ok(hist);
    assert.equal(hist.history.length >= 1, true);
    assert.equal(hist.history[0].changedBy, 'auditor@kaku.et');
  } finally {
    await db.delete(nationalProjectHistory).where(eq(nationalProjectHistory.projectId, tempProject.id));
    await db.delete(nationalProjects).where(eq(nationalProjects.id, tempProject.id));
  }
});

test('Phase 3D Addendum 2: Ethiopia Opportunity Graph connects challenges, assets, skills, and opportunities with epistemic separation', async () => {
  await ensureInitialSeed();

  const graph = await getEthiopiaOpportunityGraph();
  assert.equal(graph.summary.challengesCount >= 1, true);
  assert.equal(graph.summary.skillsCount >= 1, true);
  assert.equal(graph.summary.opportunitiesCount >= 1, true);
  assert.equal(graph.edges.length >= 6, true);
  assert.equal(graph.epistemicSynthesis.documentedFacts.length >= 1, true);
  assert.equal(graph.epistemicSynthesis.evidenceBasedInferences.length >= 1, true);
  assert.equal(graph.epistemicSynthesis.aiHypotheses.length >= 1, true);
  assert.equal(graph.epistemicSynthesis.missingInformation.length >= 1, true);
  assert.match(graph.governanceGuardrail, /separated from VERIFIED/i);
});

test('Phase 3D Addendum 3: Jobs & Skills Intelligence captures sector skills and TVET/university pathways without fabricating live vacancies', async () => {
  await ensureInitialSeed();

  const res = await getJobsSkillsIntelligence();
  assert.equal(res.records.length >= 6, true);
  assert.match(res.integrityNotice, /rather than fabricated|not fabricated/i);

  for (const r of res.records) {
    assert.ok(r.trainingProvider);
    assert.ok(r.credentialLevel);
    assert.ok(r.missingVacancyDataNote);
    assert.equal(r.skillsRequired.length > 0, true);
  }

  const techOnly = await getJobsSkillsIntelligence({ sector: 'Technology' });
  assert.equal(techOnly.records.length >= 1, true);
  assert.equal(techOnly.records.every((r) => r.sector.includes('Technology')), true);
});

test('Phase 3D Addendum 4: Market & Cost-of-Living Intelligence covers multi-category prices and forbids misleading local averages', async () => {
  await ensureInitialSeed();

  const prices = await getMarketIntelligencePrices();
  assert.equal(prices.length >= 8, true);

  const categories = new Set(prices.map((p) => p.category));
  for (const reqCat of [
    'Food & Staple Grains',
    'Export Agriculture',
    'Construction & Materials',
    'Logistics & Transport',
    'Fuel & Energy',
    'Agricultural Inputs',
    'Housing & Urban Indicators',
    'Inflation & Cost-of-Living',
  ]) {
    assert.equal(categories.has(reqCat), true, `Missing market category: ${reqCat}`);
  }

  for (const p of prices) {
    assert.ok(p.collectionMethod);
    assert.ok(p.sampleSize);
    assert.ok(p.priceScope);
    if (p.region.includes('Addis Ababa') && !p.region.includes('National')) {
      assert.equal(p.isRepresentativeNationalAverage, false);
    }
  }
});

test('Phase 3D Addendum 5: Public Service Discovery maps official channels and states non-duplication of MESOB', async () => {
  await ensureInitialSeed();

  const res = await getPublicServices();
  assert.equal(res.services.length >= 6, true);
  assert.match(res.platformNotice, /does NOT duplicate MESOB/i);

  for (const svc of res.services) {
    assert.ok(svc.responsibleInstitution);
    assert.ok(svc.officialChannel);
    assert.equal(isSafeHttpUrl(svc.officialUrl), true);
    assert.equal(svc.requiredDocuments.length > 0, true);
    assert.equal(svc.processSteps.length > 0, true);
    assert.match(svc.mesobDisclaimer, /does NOT duplicate MESOB/i);
  }
});

test('Phase 3D Addendum 6: Climate & Resilience Intelligence covers Ethiopian hazards with non-emergency EMI/NDRMC disclaimer', async () => {
  await ensureInitialSeed();

  const res = await getClimateResilienceIntel();
  assert.equal(res.records.length >= 6, true);
  assert.match(res.emergencyDisclaimer, /NOT act as an official emergency warning/i);
  assert.match(res.emergencyDisclaimer, /EMI.*NDRMC/i);

  const domains = new Set(res.records.map((r) => r.hazardOrDomain));
  for (const d of ['drought', 'flooding', 'rainfall', 'agricultural_exposure', 'water_resources', 'resilience_project']) {
    assert.equal(domains.has(d), true, `Missing climate domain: ${d}`);
  }
  for (const r of res.records) {
    assert.ok(r.missingDataNote);
    assert.ok(r.agriculturalImpact);
    assert.ok(r.resilienceProjectStatus);
  }
});

test('Phase 3D Addendum 7: International Benchmarking includes Ethiopia lessons, institutional differences, and adoption prerequisites', async () => {
  await ensureInitialSeed();

  const bench = await compareEthiopiaBenchmarks();
  assert.equal(bench.comparisons.length, 7);
  for (const comp of bench.comparisons) {
    assert.ok(comp.lessonsForEthiopia.length > 15);
    assert.ok(comp.institutionalContextDifferences.length > 15);
    assert.equal(comp.adoptionPrerequisites.length >= 2, true);
  }
});

test('Phase 3D Addendum 8: National Data Governance blocks AI hypotheses from auto-promoting to VERIFIED and grounds RAG across addendum domains', async () => {
  await ensureInitialSeed();

  const aiBlocked = await createNationalMemoryRecord({
    title: `Phase 3D AI Hypothesis Governance Test ${Date.now()}`,
    summary: 'Hypothetical policy scenario generated by AI without corroborating official documentation.',
    content: 'Temporary AI hypothesis governance test payload.',
    domain: 'investment',
    recordType: 'analysis',
    verificationStatus: 'VERIFIED',
    evidenceClassification: 'verified_fact',
    dataOrigin: 'ai_hypothesis',
    isAiGenerated: true,
    region: 'National',
    sourceName: 'AI Synthesis Guard Test',
    sourceUrl: 'https://kaku.et/governance-test',
    publishedAt: '2026-11-28',
    actorEmail: 'ai-guard-test@kaku.et',
  });

  try {
    assert.equal(aiBlocked.record.verificationStatus, 'UNVERIFIED');
    assert.equal(aiBlocked.record.evidenceClassification, 'unverified_claim');
    assert.equal(aiBlocked.record.reviewStatus, 'pending_review');
  } finally {
    await db.delete(knowledgeRecordVersions).where(eq(knowledgeRecordVersions.knowledgeRecordId, aiBlocked.record.id));
    await db.delete(knowledgeRecords).where(eq(knowledgeRecords.id, aiBlocked.record.id));
  }

  const jobsEv = await retrieveCrossDomainEvidence('What TVET and coffee grading skills are needed in Ethiopia?', null, 8);
  assert.equal(jobsEv.evidence.some((e) => e.domain === 'education' && /TVET|Skills|Grading/i.test(e.title)), true);

  const svcEv = await retrieveCrossDomainEvidence('How do I register a business commercial license on eTrade and get a TIN?', null, 8);
  assert.equal(svcEv.evidence.some((e) => e.domain === 'government' && /Public Service Guide/i.test(e.title)), true);

  const climateEv = await retrieveCrossDomainEvidence('What are drought risks and pastoral resilience programs in Borena?', null, 8);
  assert.equal(climateEv.evidence.some((e) => /Drought|Borena|Climate Resilience/i.test(e.title)), true);
});




