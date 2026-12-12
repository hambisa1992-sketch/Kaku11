import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { and, desc, eq, ilike, ne, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  aiQueries,
  auditLogs,
  businessBookings,
  businessDirectory,
  claimEvidence,
  commercialListings,
  communitySubmissions,
  economicIndicators,
  domainProfiles,
  ingestionJobs,
  knowledgeRecords,
  mapLocations,
  nationalProjects,
  sources,
  tourismDestinationIntake,
  users,
} from './src/db/schema.ts';
import { AuthRequest, optionalAuth, requireAuth, requireRole } from './src/middleware/auth.ts';
import { rateLimit } from './src/middleware/rateLimit.ts';
import { normalizeTourismName } from './src/services/tourismIntake.ts';
import { getTourismSourceRegistry } from './src/services/tourismSourceRegistry.ts';
import { isSafeHttpUrl, sanitizeUntrustedText, sha256, slugify } from './src/lib/security.ts';
import { assertFactualProvenance, hasPublicFactualProvenance, hasValidCoordinates, isCalendarDate } from './src/lib/evidencePolicy.ts';
import { toPublicRfq } from './src/lib/businessSecurity.ts';
const hasProjectEvidence = (project: typeof nationalProjects.$inferSelect): boolean =>
  hasPublicFactualProvenance({
    sourceUrl: project.supportingSources?.[0]?.url,
    sourceName: project.sourcePublisher || project.supportingSources?.[0]?.name,
    sourcePublishedAt: project.sourcePublishedAt || project.supportingSources?.[0]?.publishedDate,
    geographicScope: project.geographicScope,
    verificationStatus: project.verificationStatus,
    dataOrigin: project.dataOrigin,
  });


import { AiServiceError, aiProvider } from './src/services/aiProvider.ts';
import { discoverOpenAlexWorks } from './src/services/openAlexDiscovery.ts';
import {
  runDueSources,
  runSourceCollection,
  startAutonomousScheduler,
} from './src/services/collector.ts';
import { getCorroborationReport } from './src/services/corroboration.ts';
import {
  DOMAIN_DEFINITIONS,
  getDomainIntelligenceBundle,
  getRegionDetailBySlug,
  getRegionsDirectory,
} from './src/services/domainIntelligence.ts';
import {
  BUSINESS_CATEGORIES,
  ensureBusinessMarketplaceSeed,
  searchBusinessesWithAI,
} from './src/services/businessMarketplace.ts';
import { getEntityDetailBySlug, getEntityDirectory, getEthiopiaOpportunityGraph } from './src/services/knowledgeGraph.ts';
import { retrieveCrossDomainEvidence, retrieveEthiopianEvidence } from './src/services/retrieval.ts';
import { ensureInitialSeed } from './src/services/seedData.ts';
import { getCompetitiveCapabilityMatrix } from './src/services/competitiveMatrix.ts';
import { getMarketIntelligencePrices } from './src/services/marketIntelligence.ts';
import { getOpportunityRadarLeads } from './src/services/opportunityRadar.ts';
import { createRfq, getRfqs, addQuotationToRfq } from './src/services/requestNetwork.ts';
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
} from './src/services/trustNetwork.ts';
import { 
  getBusinessWorkspaceData, 
  createBusinessLead, 
  updateLeadStage, 
  addBusinessTeamMember,
  hasBusinessWorkspaceAccess,
  hasLeadWorkspaceAccess,
  hasBusinessWorkspaceRoleAccess,
  hasLeadWorkspaceRoleAccess
} from './src/services/businessCopilot.ts';
import { 
  generateTravelItinerary, 
  getTravelDestinationsWithBusinesses 
} from './src/services/travelCompanion.ts';
import { 
  submitKnowledgeContribution, 
  getKnowledgeContributions, 
  reviewKnowledgeContribution 
} from './src/services/openKnowledge.ts';
import { 
  getRegionalCoverageAnalytics, 
  getEthiopianPaymentProvidersAnalysis, 
  getOfflineOnboardingSchema 
} from './src/services/coverageStrategy.ts';
import {
  createNationalMemoryRecord,
  getNationalMemoryRecordWithHistory,
  queryNationalMemory,
  reviseNationalMemoryRecord,
} from './src/services/nationalMemory.ts';
import { getNationalCoverageIntelligence } from './src/services/nationalCoverage.ts';
import { getCitiesDirectory, getCityDossierBySlug } from './src/services/cityIntelligence.ts';
import { getNationalAssets } from './src/services/nationalAssets.ts';
import { compareEthiopiaBenchmarks, syncBenchmarksFromWorldBank } from './src/services/internationalBenchmark.ts';
import {
  getDevelopmentObservatory,
  getProjectObservatoryHistory,
  updateObservatoryProjectWithHistory,
} from './src/services/nationalObservatory.ts';
import { getJobsSkillsIntelligence } from './src/services/jobsSkillsIntelligence.ts';
import { getPublicServices } from './src/services/publicServices.ts';
import { getClimateResilienceIntel } from './src/services/climateResilience.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=()');
  next();
});

// Explicit origin allowlist for a separately hosted frontend (e.g. Cloudflare Pages).
// Never use wildcard CORS for this authenticated API.
const configuredCorsOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);
const allowedCorsOrigins = new Set([
  ...configuredCorsOrigins,
  // Canonical public Cloudflare Pages production origin. Keep exact-match
  // allowlisting; preview hosts are handled by the narrowly scoped regex below.
  'https://kaku-ethiopia.pages.dev',
  ...(process.env.NODE_ENV === 'production'
    ? []
    : ['http://localhost:5173', 'http://127.0.0.1:5173']),
]);

// Allow HTTPS preview deployments belonging to this one Cloudflare Pages project.
// This avoids adding every generated branch-preview hostname to Render manually.
const isAllowedCorsOrigin = (origin: string) =>
  allowedCorsOrigins.has(origin) ||
  /^https:\/\/[a-z0-9-]+\.kaku-ethiopia\.pages\.dev$/i.test(origin);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && isAllowedCorsOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
  }

  if (req.method === 'OPTIONS') {
    if (origin && !isAllowedCorsOrigin(origin)) {
      return res.status(403).json({ error: 'Origin is not allowed.' });
    }
    return res.status(204).end();
  }

  next();
});

const BENCHMARK_QUESTIONS = [
  "What source-backed records describe the country’s major export categories?",
  "Explain Ethiopia's economic structure.",
  'What dated evidence is available about major infrastructure projects?',
  'How can a foreign investor establish a business in Ethiopia?',
  'What evidence-reviewed heritage and tourism destinations are currently recorded?',
  'What source-backed information is available about agricultural production and coffee?',
  'Compare official and independent perspectives on Ethiopia’s 2024 exchange rate reform.',
  'What changed in Ethiopia’s latest macroeconomic policy?',
  'What evidence describes industrial park status and the relevant regulatory context?',
  'What verified public information is available for living and working in Ethiopian cities?',
];

async function recordAudit(
  actor: AuthRequest['dbUser'],
  action: string,
  targetType: string,
  targetId: string,
  details?: Record<string, unknown>
) {
  if (!actor) return;
  try {
    await db.insert(auditLogs).values({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action,
      targetType,
      targetId,
      details: details || {},
    });
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
}

app.get('/api/health', async (_req, res) => {
  try {
    await ensureInitialSeed();
    res.json({
      status: 'ok',
      platform: 'KAKU Ethiopia',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(503).json({
      status: 'degraded',
      error: 'Database service unavailable. Please retry shortly.',
    });
  }
});

app.get('/api/overview', async (_req, res) => {
  try {
    await ensureInitialSeed();
    const [records, indicators, projects, activeSources, jobs] = await Promise.all([
      db
        .select({
          id: knowledgeRecords.id,
          slug: knowledgeRecords.slug,
          title: knowledgeRecords.title,
          summary: knowledgeRecords.summary,
          domain: knowledgeRecords.domain,
          recordType: knowledgeRecords.recordType,
          verificationStatus: knowledgeRecords.verificationStatus,
          dataOrigin: knowledgeRecords.dataOrigin,
          isSeedData: knowledgeRecords.isSeedData,
          region: knowledgeRecords.region,
          sourceName: knowledgeRecords.sourceName,
          sourceUrl: knowledgeRecords.sourceUrl,
          publishedAt: knowledgeRecords.publishedAt,
          reportingPeriod: knowledgeRecords.reportingPeriod,
          entities: knowledgeRecords.entities,
          geographicCoverage: knowledgeRecords.geographicCoverage,
          reviewStatus: knowledgeRecords.reviewStatus,
        })
        .from(knowledgeRecords)
         .where(and(eq(knowledgeRecords.reviewStatus, 'published'), ne(knowledgeRecords.dataOrigin, 'seed_reference')))
        .orderBy(desc(knowledgeRecords.publishedAt), desc(knowledgeRecords.id))
        .limit(36),
      db.select().from(economicIndicators).where(ne(economicIndicators.dataOrigin, 'seed_reference')),
      db.select().from(nationalProjects).where(and(ne(nationalProjects.dataOrigin, 'seed_reference'), eq(nationalProjects.verificationStatus, 'VERIFIED'))).orderBy(desc(nationalProjects.lastVerifiedAt)),
      db.select().from(sources).where(eq(sources.isActive, true)),
      db.select().from(ingestionJobs).orderBy(desc(ingestionJobs.startedAt)).limit(10),
    ]);

    res.json({
      records: records.filter(hasPublicFactualProvenance),
      indicators: indicators.filter(hasPublicFactualProvenance),
      projects: projects.filter(hasProjectEvidence),
      sourcesCount: activeSources.length,
      recentJobs: jobs,
    });
  } catch (error) {
    console.error('Overview endpoint failed:', error);
    res.status(500).json({ error: 'Unable to load KAKU Ethiopia overview.' });
  }
});

app.get('/api/knowledge', async (req, res) => {
  try {
    await ensureInitialSeed();
    const domain = typeof req.query.domain === 'string' ? req.query.domain.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const origin = typeof req.query.origin === 'string' ? req.query.origin.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions = [eq(knowledgeRecords.reviewStatus, 'published'), ne(knowledgeRecords.dataOrigin, 'seed_reference')];
    if (domain && domain !== 'all') {
      conditions.push(eq(knowledgeRecords.domain, domain));
    }
    if (status && status !== 'all') {
      conditions.push(eq(knowledgeRecords.verificationStatus, status));
    }
    if (origin && origin !== 'all') {
      conditions.push(eq(knowledgeRecords.dataOrigin, origin));
    }
    if (q) {
      const pattern = `%${q}%`;
      const searchCond = or(
        ilike(knowledgeRecords.title, pattern),
        ilike(knowledgeRecords.summary, pattern),
        ilike(knowledgeRecords.content, pattern)
      );
      if (searchCond) conditions.push(searchCond);
    }

    const rows = await db
      .select({
        id: knowledgeRecords.id,
        slug: knowledgeRecords.slug,
        title: knowledgeRecords.title,
        summary: knowledgeRecords.summary,
        content: knowledgeRecords.content,
        domain: knowledgeRecords.domain,
        recordType: knowledgeRecords.recordType,
        verificationStatus: knowledgeRecords.verificationStatus,
        dataOrigin: knowledgeRecords.dataOrigin,
        isSeedData: knowledgeRecords.isSeedData,
        language: knowledgeRecords.language,
        region: knowledgeRecords.region,
        sourceName: knowledgeRecords.sourceName,
        sourceUrl: knowledgeRecords.sourceUrl,
        publishedAt: knowledgeRecords.publishedAt,
        reportingPeriod: knowledgeRecords.reportingPeriod,
        entities: knowledgeRecords.entities,
      })
      .from(knowledgeRecords)
      .where(and(...conditions))
      .orderBy(desc(knowledgeRecords.publishedAt), desc(knowledgeRecords.id))
      .limit(80);

    res.json({ records: rows.filter(hasPublicFactualProvenance) });
  } catch (error) {
    console.error('Knowledge query failed:', error);
    res.status(500).json({ error: 'Failed to retrieve knowledge records.' });
  }
});

app.get('/api/knowledge/:slug', async (req, res) => {
  try {
    await ensureInitialSeed();
    const [record] = await db
      .select()
      .from(knowledgeRecords)
      .where(eq(knowledgeRecords.slug, req.params.slug))
      .limit(1);

    if (!record || record.reviewStatus !== 'published' || !hasPublicFactualProvenance(record)) {
      return res.status(404).json({ error: 'Knowledge record not found.' });
    }

    const evidence = await db
      .select()
      .from(claimEvidence)
      .where(eq(claimEvidence.knowledgeRecordId, record.id));

    res.json({ record, evidence });
  } catch (error) {
    console.error('Knowledge detail failed:', error);
    res.status(500).json({ error: 'Failed to load knowledge record details.' });
  }
});

app.get('/api/projects', async (req, res) => {
  try {
    await ensureInitialSeed();
    const sector = typeof req.query.sector === 'string' ? req.query.sector.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';

    const conditions = [ne(nationalProjects.dataOrigin, 'seed_reference'), eq(nationalProjects.verificationStatus, 'VERIFIED')];
    if (sector && sector !== 'all') {
      conditions.push(eq(nationalProjects.sector, sector));
    }
    if (status && status !== 'all') {
      conditions.push(eq(nationalProjects.status, status));
    }

    const rows = conditions.length
      ? await db.select().from(nationalProjects).where(and(...conditions))
      : await db.select().from(nationalProjects);

    res.json({ projects: rows.filter(hasProjectEvidence) });
  } catch (error) {
    console.error('Projects query failed:', error);
    res.status(500).json({ error: 'Failed to retrieve national projects.' });
  }
});

app.get('/api/map', async (req, res) => {
  try {
    await ensureInitialSeed();
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

    const [locations, projects] = await Promise.all([
      category && category !== 'all' && category !== 'project'
        ? db.select().from(mapLocations).where(and(eq(mapLocations.category, category), eq(mapLocations.verificationStatus, 'VERIFIED')))
        : db.select().from(mapLocations).where(eq(mapLocations.verificationStatus, 'VERIFIED')),
      db.select().from(nationalProjects).where(and(ne(nationalProjects.dataOrigin, 'seed_reference'), eq(nationalProjects.verificationStatus, 'VERIFIED'))),
    ]);

    const projectMarkers = projects.filter((project) =>
      hasProjectEvidence(project) && hasValidCoordinates(project.latitude, project.longitude)
    ).map((p) => ({
      id: `project-${p.id}`,
      name: p.name,
      category: 'project',
      sector: p.sector,
      status: p.status,
      region: p.region,
      latitude: p.latitude,
      longitude: p.longitude,
      summary: p.description,
      sourceName: p.sourcePublisher || p.supportingSources?.[0]?.name || null,
      sourceUrl: p.supportingSources?.[0]?.url || null,
      sourcePublishedAt: p.sourcePublishedAt || p.supportingSources?.[0]?.publishedDate || null,
      geographicScope: p.geographicScope || null,
      verificationStatus: p.verificationStatus,
    }));

    const locationMarkers =
      category === 'project'
        ? []
        : locations.filter((location) =>
          hasPublicFactualProvenance(location) && hasValidCoordinates(location.latitude, location.longitude)
        ).map((l) => ({
            id: `loc-${l.id}`,
            name: l.name,
            category: l.category,
            sector: l.category,
            status: 'Verified Location',
            region: l.region,
            latitude: l.latitude,
            longitude: l.longitude,
            summary: l.summary,
            sourceName: l.sourceName,
            sourceUrl: l.sourceUrl,
            sourcePublishedAt: l.sourcePublishedAt,
            geographicScope: l.geographicScope,
            verificationStatus: l.verificationStatus,
          }));

    res.json({
      markers: [...projectMarkers, ...locationMarkers],
    });
  } catch (error) {
    console.error('Map endpoint failed:', error);
    res.status(500).json({ error: 'Failed to load geographic intelligence markers.' });
  }
});

const sourceRegistrationSchema = z.object({
  name: z.string().min(2).max(180),
  feedUrl: z.string().url(),
  category: z.string().min(2).max(80),
  country: z.string().min(2).max(100),
  language: z.string().min(2).max(12).default('en'),
  publisher: z.string().min(2).max(180),
  sourceType: z.enum(['api', 'rss', 'web_public', 'institutional_report', 'research_index']),
  integrationMethod: z.string().min(5).max(240),
  accessNotes: z.string().min(5).max(500),
  collectionFrequencyMinutes: z.number().int().min(15).max(10080).default(360),
  requiresAuth: z.boolean().default(false),
});

app.post('/api/sources', rateLimit(10, 60 * 1000), requireAuth, requireRole(['admin', 'editor']), async (req: AuthRequest, res) => {
  const parsed = sourceRegistrationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid source registration.' });
  }
  const data = parsed.data;
  if (!isSafeHttpUrl(data.feedUrl)) {
    return res.status(400).json({ error: 'Source feed must use a safe public HTTP or HTTPS URL.' });
  }
  try {
    const normalizedUrl = new URL(data.feedUrl);
    const [created] = await db.insert(sources).values({
      name: sanitizeUntrustedText(data.name, 180),
      domain: normalizedUrl.hostname.toLowerCase(),
      feedUrl: normalizedUrl.toString(),
      category: data.category,
      country: data.country,
      language: data.language,
      publisher: sanitizeUntrustedText(data.publisher, 180),
      sourceType: data.sourceType,
      integrationMethod: sanitizeUntrustedText(data.integrationMethod, 240),
      accessNotes: sanitizeUntrustedText(data.accessNotes, 500),
      collectionFrequencyMinutes: data.collectionFrequencyMinutes,
      isActive: true,
      healthStatus: 'registered_unintegrated',
      requiresAuth: data.requiresAuth,
    }).returning();
    res.status(201).json({ source: created });
  } catch (error) {
    console.error('Source registration failed:', error);
    res.status(409).json({ error: 'Source could not be registered; its domain may already exist.' });
  }
});

app.get('/api/sources', async (_req, res) => {
  try {
    await ensureInitialSeed();
    const list = await db.select().from(sources).orderBy(sources.name);
    const publicList = list.map((source) => ({ ...source, reliabilityScore: null, reliabilityTier: 'not_assessed' }));
    const healthSummary = {
      active_collecting: list.filter((s) => s.isActive && s.healthStatus === 'active_collecting').length,
      temporarily_failing: list.filter((s) => s.isActive && s.healthStatus === 'temporarily_failing').length,
      registered_unintegrated: list.filter((s) => s.isActive && s.healthStatus === 'registered_unintegrated').length,
      awaiting_credentials: list.filter((s) => s.isActive && s.healthStatus === 'awaiting_credentials').length,
      disabled: list.filter((s) => !s.isActive || s.healthStatus === 'disabled').length,
      total: list.length,
    };
    res.json({ sources: publicList, healthSummary });
  } catch (error) {
    console.error('Sources query failed:', error);
    res.status(500).json({ error: 'Failed to load source registry.' });
  }
});

app.get('/api/tiers', (_req, res) => {
  res.json({ tiers: [], status: 'not_configured', message: 'Commercial tiers and quotas are not yet configured in the shared database.' });
});

app.get('/api/entities', async (req, res) => {
  try {
    await ensureInitialSeed();
    const entityType = typeof req.query.type === 'string' ? req.query.type.trim() : 'all';
    const domain = typeof req.query.domain === 'string' ? req.query.domain.trim() : 'all';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const data = await getEntityDirectory({ entityType, domain, q });
    res.json(data);
  } catch (error) {
    console.error('Entity directory failed:', error);
    res.status(500).json({ error: 'Failed to load canonical Ethiopia entity registry.' });
  }
});

app.get('/api/entities/:slug', async (req, res) => {
  try {
    await ensureInitialSeed();
    const detail = await getEntityDetailBySlug(req.params.slug);
    if (!detail) {
      return res.status(404).json({ error: 'Canonical entity not found.' });
    }
    res.json(detail);
  } catch (error) {
    console.error('Entity detail failed:', error);
    res.status(500).json({ error: 'Failed to load entity dossier.' });
  }
});

app.get('/api/corroboration', async (_req, res) => {
  try {
    await ensureInitialSeed();
    const clusters = await getCorroborationReport();
    res.json({ clusters });
  } catch (error) {
    console.error('Corroboration report failed:', error);
    res.status(500).json({ error: 'Failed to load cross-source claim corroboration.' });
  }
});

app.get('/api/commercial/listings', async (req, res) => {
  try {
    await ensureInitialSeed();
    const listingType = typeof req.query.type === 'string' ? req.query.type.trim() : 'all';
    const sector = typeof req.query.sector === 'string' ? req.query.sector.trim() : '';
    const conditions = [eq(commercialListings.status, 'active')];
    if (listingType && listingType !== 'all') {
      conditions.push(eq(commercialListings.listingType, listingType));
    }
    if (sector && sector !== 'all') {
      conditions.push(ilike(commercialListings.sector, `%${sector}%`));
    }
    const rows = await db
      .select()
      .from(commercialListings)
      .where(and(...conditions))
      .orderBy(commercialListings.isSponsored, desc(commercialListings.id));

    res.json({
      listings: rows.filter(hasPublicFactualProvenance),
      editorialIndependenceNotice:
        'Commercial directory entries and disclosed sponsored placements are strictly isolated from KAKU factual search ranking, AI synthesis, and verification statuses.',
    });
  } catch (error) {
    console.error('Commercial listings failed:', error);
    res.status(500).json({ error: 'Failed to load commercial opportunity listings.' });
  }
});

app.get('/api/domains', async (_req, res) => {
  try {
    await ensureInitialSeed();
    res.json({ domains: DOMAIN_DEFINITIONS });
  } catch (error) {
    console.error('Domains list failed:', error);
    res.status(500).json({ error: 'Failed to load domain definitions.' });
  }
});

app.get('/api/domains/:domainId', async (req, res) => {
  try {
    await ensureInitialSeed();
    const domainId = req.params.domainId.trim().toLowerCase();
    if (!DOMAIN_DEFINITIONS.some((d) => d.id === domainId)) {
      return res.status(404).json({ error: 'Unknown intelligence domain.' });
    }
    const bundle = await getDomainIntelligenceBundle(domainId);
    res.json(bundle);
  } catch (error) {
    console.error('Domain bundle failed:', error);
    res.status(500).json({ error: 'Failed to load domain intelligence bundle.' });
  }
});

app.get('/api/regions', async (_req, res) => {
  try {
    await ensureInitialSeed();
    const data = await getRegionsDirectory();
    res.json(data);
  } catch (error) {
    console.error('Regions directory failed:', error);
    res.status(500).json({ error: 'Failed to load Ethiopian regions directory.' });
  }
});

app.get('/api/regions/:slug', async (req, res) => {
  try {
    await ensureInitialSeed();
    const detail = await getRegionDetailBySlug(req.params.slug);
    if (!detail) {
      return res.status(404).json({ error: 'Ethiopian region not found.' });
    }
    res.json(detail);
  } catch (error) {
    console.error('Region detail failed:', error);
    res.status(500).json({ error: 'Failed to load region dossier.' });
  }
});

export const communitySubmissionSchema = z.object({
  submissionType: z.enum([
    'knowledge_correction',
    'tourism_destination',
    'institution_profile',
    'business_listing',
    'regional_update',
  ]),
  domain: z.enum([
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
  ]),
  region: z.string().min(2).max(120),
  title: z.string().min(4).max(200),
  organizationName: z.string().max(160).optional().nullable(),
  summary: z.string().min(15).max(1500),
  sourceUrl: z
    .union([
      z.literal(''),
      z.string().url().refine(isSafeHttpUrl, 'Must be a valid public http/https URL'),
    ])
    .optional()
    .nullable(),
  sourcePublisher: z.string().max(180).optional().nullable(),
  sourcePublishedAt: z.string().refine(isCalendarDate, 'Must be a valid YYYY-MM-DD publication date').optional().nullable(),
  geographicScope: z.string().max(160).optional().nullable(),
  submitterName: z.string().min(2).max(120),
  submitterEmail: z.string().email().max(160),
});

app.post('/api/submissions', rateLimit(10, 60 * 1000), async (req, res) => {
  const parsed = communitySubmissionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid submission payload.',
    });
  }

  try {
    await ensureInitialSeed();
    const data = parsed.data;
    const [created] = await db
      .insert(communitySubmissions)
      .values({
        submissionType: data.submissionType,
        domain: data.domain,
        region: sanitizeUntrustedText(data.region, 120),
        title: sanitizeUntrustedText(data.title, 200),
        organizationName: data.organizationName
          ? sanitizeUntrustedText(data.organizationName, 160)
          : null,
        summary: sanitizeUntrustedText(data.summary, 1500),
        sourceUrl: data.sourceUrl && data.sourceUrl.trim() ? data.sourceUrl.trim() : null,
        sourcePublisher: data.sourcePublisher ? sanitizeUntrustedText(data.sourcePublisher, 180) : null,
        sourcePublishedAt: data.sourcePublishedAt || null,
        geographicScope: data.geographicScope ? sanitizeUntrustedText(data.geographicScope, 160) : null,
        submitterName: sanitizeUntrustedText(data.submitterName, 120),
        submitterEmail: data.submitterEmail.trim().toLowerCase(),
        status: 'pending_review',
      })
      .returning();

    res.status(201).json({
      submission: created,
      message:
        'Thank you. Your submission has entered KAKU Ethiopia’s editorial verification queue and will be reviewed against public sources before publication.',
    });
  } catch (error) {
    console.error('Community submission failed:', error);
    res.status(500).json({ error: 'Unable to save community submission.' });
  }
});

const tourismDestinationIntakeSchema = z.object({
  title: z.string().min(4).max(200),
  category: z.enum(['nature', 'heritage', 'culture', 'adventure', 'wildlife', 'water', 'city', 'community', 'other']),
  region: z.string().min(2).max(120),
  zone: z.string().max(120).optional().nullable(),
  woreda: z.string().max(120).optional().nullable(),
  locality: z.string().max(120).optional().nullable(),
  kebele: z.string().max(120).optional().nullable(),
  village: z.string().max(120).optional().nullable(),
  settlementType: z.enum(['urban', 'rural', 'mixed', 'unknown']).default('unknown'),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  coordinateSourceUrl: z.string().url().refine(isSafeHttpUrl, 'Coordinate source must be a safe public URL').optional().nullable(),
  summary: z.string().min(15).max(1500),
  sourceName: z.string().min(2).max(160),
  sourceUrl: z.string().url().refine(isSafeHttpUrl, 'Source must be a safe public URL'),
  sourcePublishedAt: z.string().refine(isCalendarDate, 'Source publication date must be a valid calendar date.').optional().nullable(),
  evidenceNotes: z.string().max(1200).optional().nullable(),
  submitterName: z.string().min(2).max(120),
  submitterEmail: z.string().email().max(160),
}).superRefine((value, context) => {
  if ((value.latitude == null) !== (value.longitude == null)) {
    context.addIssue({ code: 'custom', message: 'Provide both latitude and longitude, or leave both blank.', path: ['latitude'] });
  }
  if (value.latitude != null && !value.coordinateSourceUrl) {
    context.addIssue({ code: 'custom', message: 'Provide a source URL for the submitted coordinates.', path: ['coordinateSourceUrl'] });
  }
});

app.post('/api/tourism/intake', rateLimit(5, 60 * 1000), async (req, res) => {
  const parsed = tourismDestinationIntakeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid destination suggestion.' });
  }
  try {
    const data = parsed.data;
    const normalizedName = normalizeTourismName(data.title);
    const normalizedRegion = normalizeTourismName(data.region);
    const catalogueRows = await db.select({
      id: domainProfiles.id,
      title: domainProfiles.title,
      region: domainProfiles.region,
      category: domainProfiles.category,
    }).from(domainProfiles).where(eq(domainProfiles.domain, 'tourism')).limit(500);
    const catalogueDuplicate = catalogueRows.find((row) =>
      row.category !== 'travel_routes' &&
      row.category !== 'travel_advisory' &&
      normalizeTourismName(row.title) === normalizedName &&
      normalizeTourismName(row.region) === normalizedRegion
    );
    const [possibleDuplicate] = catalogueDuplicate ? [] : await db.select({ id: tourismDestinationIntake.id })
      .from(tourismDestinationIntake)
      .where(and(
        eq(tourismDestinationIntake.normalizedName, normalizedName),
        eq(tourismDestinationIntake.normalizedRegion, normalizedRegion)
      ))
      .orderBy(desc(tourismDestinationIntake.createdAt))
      .limit(1);

    const [created] = await db.insert(tourismDestinationIntake).values({
      title: sanitizeUntrustedText(data.title, 200),
      normalizedName,
      category: data.category,
      region: sanitizeUntrustedText(data.region, 120),
      normalizedRegion,
      zone: data.zone ? sanitizeUntrustedText(data.zone, 120) : null,
      woreda: data.woreda ? sanitizeUntrustedText(data.woreda, 120) : null,
      locality: data.locality ? sanitizeUntrustedText(data.locality, 120) : null,
      kebele: data.kebele ? sanitizeUntrustedText(data.kebele, 120) : null,
      village: data.village ? sanitizeUntrustedText(data.village, 120) : null,
      settlementType: data.settlementType,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      coordinateSourceUrl: data.coordinateSourceUrl || null,
      summary: sanitizeUntrustedText(data.summary, 1500),
      sourceName: sanitizeUntrustedText(data.sourceName, 160),
      sourceUrl: data.sourceUrl,
      sourcePublishedAt: data.sourcePublishedAt || null,
      evidenceNotes: data.evidenceNotes ? sanitizeUntrustedText(data.evidenceNotes, 1200) : null,
      submitterName: sanitizeUntrustedText(data.submitterName, 120),
      submitterEmail: data.submitterEmail.trim().toLowerCase(),
      status: 'pending_review',
      duplicateCandidateId: catalogueDuplicate?.id ?? possibleDuplicate?.id ?? null,
      duplicateCandidateType: catalogueDuplicate ? 'public_catalogue' : possibleDuplicate ? 'intake' : null,
    }).returning();

    return res.status(201).json({
      submission: created,
      duplicateCandidate: catalogueDuplicate
        ? { type: 'public_catalogue', id: catalogueDuplicate.id, title: catalogueDuplicate.title }
        : possibleDuplicate ? { type: 'intake', id: possibleDuplicate.id } : null,
      message: possibleDuplicate
        ? 'Your suggestion was saved for review and flagged for a possible duplicate. It will not be published automatically.'
        : 'Your destination suggestion was saved for editorial review. It will not be published automatically.',
    });
  } catch (error) {
    console.error('Tourism destination intake failed:', error);
    return res.status(500).json({ error: 'Unable to save this destination suggestion.' });
  }
});

app.get('/api/admin/tourism/intake', requireAuth, requireRole(['admin', 'editor']), async (req, res) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : 'pending_review';
    const allowedStatuses = ['pending_review', 'needs_more_evidence', 'possible_duplicate', 'approved_for_editorial_import', 'rejected'];
    if (!allowedStatuses.includes(status)) return res.status(400).json({ error: 'Unsupported review status.' });
    const rows = await db.select().from(tourismDestinationIntake)
      .where(eq(tourismDestinationIntake.status, status))
      .orderBy(desc(tourismDestinationIntake.createdAt))
      .limit(100);
    return res.json({ submissions: rows, status, limit: 100 });
  } catch (error) {
    console.error('Tourism intake review queue failed:', error);
    return res.status(500).json({ error: 'Unable to load tourism review queue.' });
  }
});

const tourismIntakeReviewSchema = z.object({
  status: z.enum(['needs_more_evidence', 'possible_duplicate', 'approved_for_editorial_import', 'rejected']),
  reviewerNotes: z.string().min(5).max(1500),
});

app.patch('/api/admin/tourism/intake/:id/review', requireAuth, requireRole(['admin', 'editor']), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid intake record ID.' });
  const parsed = tourismIntakeReviewSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid review decision.' });
  try {
    const [previous] = await db.select().from(tourismDestinationIntake).where(eq(tourismDestinationIntake.id, id)).limit(1);
    if (!previous) return res.status(404).json({ error: 'Destination suggestion not found.' });
    const [updated] = await db.update(tourismDestinationIntake).set({
      status: parsed.data.status,
      reviewerNotes: sanitizeUntrustedText(parsed.data.reviewerNotes, 1500),
      reviewedBy: req.dbUser?.email || req.user?.uid || 'authorized-reviewer',
      reviewedAt: new Date(),
    }).where(eq(tourismDestinationIntake.id, id)).returning();
    if (!updated) return res.status(404).json({ error: 'Destination suggestion not found.' });
    await recordAudit(req.dbUser, 'REVIEW_TOURISM_DESTINATION_INTAKE', 'tourism_destination_intake', String(id), {
      before: previous,
      after: updated,
      sourceUrl: updated.sourceUrl,
    });
    return res.json({
      submission: updated,
      message: parsed.data.status === 'approved_for_editorial_import'
        ? 'Approved for a separate editorial import step. This decision does not publish a destination.'
        : 'Review decision saved.',
    });
  } catch (error) {
    console.error('Tourism intake review decision failed:', error);
    return res.status(500).json({ error: 'Unable to save review decision.' });
  }
});


app.get('/api/tourism/sources', async (_req, res) => {
  try {
    const registered = await db.select().from(sources)
      .where(and(eq(sources.category, 'tourism'), eq(sources.isActive, true)))
      .orderBy(sources.name);
    return res.json(getTourismSourceRegistry(registered));
  } catch (error) {
    console.error('Tourism source registry query failed:', error);
    return res.status(500).json({ error: 'Unable to load database-registered tourism sources.' });
  }
});

app.get('/api/business-marketplace', async (req, res) => {
  try {
    await ensureBusinessMarketplaceSeed();
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const region = typeof req.query.region === 'string' ? req.query.region.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions = [eq(businessDirectory.status, 'active'), eq(businessDirectory.verificationStatus, 'VERIFIED')];
    if (category && category !== 'all') {
      conditions.push(eq(businessDirectory.category, category));
    }
    if (region && region !== 'all') {
      conditions.push(ilike(businessDirectory.region, `%${region}%`));
    }
    if (q) {
      const pattern = `%${q}%`;
      const searchCond = or(
        ilike(businessDirectory.name, pattern),
        ilike(businessDirectory.summary, pattern),
        ilike(businessDirectory.cityTown, pattern),
        ilike(businessDirectory.address, pattern)
      );
      if (searchCond) conditions.push(searchCond);
    }

    const rows = await db
      .select()
      .from(businessDirectory)
      .where(and(...conditions))
      .orderBy(businessDirectory.isSponsored, desc(businessDirectory.id))
      .limit(100);

    res.json({
      categories: BUSINESS_CATEGORIES,
      businesses: rows.filter(hasPublicFactualProvenance),
    });
  } catch (error) {
    console.error('Business marketplace list failed:', error);
    res.status(500).json({ error: 'Failed to load business marketplace directory.' });
  }
});

app.get('/api/businesses/:slug', async (req, res) => {
  try {
    await ensureBusinessMarketplaceSeed();
    const [business] = await db
      .select()
      .from(businessDirectory)
      .where(and(eq(businessDirectory.slug, req.params.slug), eq(businessDirectory.status, 'active'), eq(businessDirectory.verificationStatus, 'VERIFIED')))
      .limit(1);

    if (!business || !hasPublicFactualProvenance(business)) {
      return res.status(404).json({ error: 'Business profile not found.' });
    }

    const bookings = await db
      .select()
      .from(businessBookings)
      .where(eq(businessBookings.businessId, business.id))
      .orderBy(desc(businessBookings.createdAt))
      .limit(10);

    res.json({ business, bookings });
  } catch (error) {
    console.error('Business detail failed:', error);
    res.status(500).json({ error: 'Failed to load business profile.' });
  }
});

const registerBusinessSchema = z.object({
  name: z.string().min(3).max(160),
  category: z.string().min(2).max(80),
  region: z.string().min(2).max(100),
  zone: z.string().max(100).optional().nullable(),
  woreda: z.string().max(100).optional().nullable(),
  cityTown: z.string().min(2).max(100),
  address: z.string().min(5).max(250),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  summary: z.string().min(15).max(400),
  description: z.string().min(30).max(3000),
  servicesOffered: z.array(z.string()).default([]),
  contactPhone: z.string().min(7).max(50),
  contactEmail: z.string().email().optional().nullable(),
  websiteUrl: z.union([z.literal(''), z.string().url()]).optional().nullable(),
  sourcePublisher: z.string().max(160).optional().nullable(),
  sourceUrl: z.union([z.literal(''), z.string().url()]).optional().nullable(),
  sourcePublishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  geographicScope: z.string().max(160).optional().nullable(),
  verificationTier: z.enum(['self_submitted', 'source_discovered', 'identity_verified', 'service_verified']).optional(),
});

app.post('/api/businesses', rateLimit(5, 60 * 1000), optionalAuth, async (req: AuthRequest, res) => {
  const parsed = registerBusinessSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid business registration payload.' });
  }

  try {
    await ensureBusinessMarketplaceSeed();
    const data = parsed.data;
    if (data.sourceUrl && !isSafeHttpUrl(data.sourceUrl)) {
      return res.status(400).json({ error: 'Evidence URL must use a safe public HTTP or HTTPS address.' });
    }
    if (data.sourcePublishedAt && !isCalendarDate(data.sourcePublishedAt)) {
      return res.status(400).json({ error: 'Evidence publication date must be a valid YYYY-MM-DD date.' });
    }
    const slug = `${slugify(data.name)}-${slugify(data.cityTown)}`;
    const [created] = await db
      .insert(businessDirectory)
      .values({
        slug,
        name: sanitizeUntrustedText(data.name, 160),
        category: data.category,
        region: sanitizeUntrustedText(data.region, 100),
        zone: data.zone ? sanitizeUntrustedText(data.zone, 100) : null,
        woreda: data.woreda ? sanitizeUntrustedText(data.woreda, 100) : null,
        cityTown: sanitizeUntrustedText(data.cityTown, 100),
        address: sanitizeUntrustedText(data.address, 250),
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        summary: sanitizeUntrustedText(data.summary, 400),
        description: sanitizeUntrustedText(data.description, 3000),
        servicesOffered: data.servicesOffered,
        contactPhone: sanitizeUntrustedText(data.contactPhone, 50),
        contactEmail: data.contactEmail ? data.contactEmail.trim().toLowerCase() : null,
        websiteUrl: data.websiteUrl && data.websiteUrl.trim() ? data.websiteUrl.trim() : null,
        // A registrant cannot self-assign verification or publish a factual listing.
        verificationTier: 'self_submitted',
        verificationStatus: 'UNVERIFIED',
        status: 'pending_review',
        sourceName: data.sourcePublisher ? sanitizeUntrustedText(data.sourcePublisher, 160) : null,
        sourceUrl: data.sourceUrl && data.sourceUrl.trim() ? data.sourceUrl.trim() : null,
        sourcePublishedAt: data.sourcePublishedAt || null,
        geographicScope: data.geographicScope ? sanitizeUntrustedText(data.geographicScope, 160) : null,
        ownerUid: req.dbUser?.uid || null,
        lastVerifiedAt: null,
      })
      .returning();

    res.status(201).json({
      business: created,
      message: 'Business profile successfully registered in KAKU Business & Services Discovery Marketplace.',
    });
  } catch (error) {
    console.error('Business registration failed:', error);
    res.status(500).json({ error: 'Failed to register business (slug may already exist).' });
  }
});

const businessInquirySchema = z.object({
  customerName: z.string().min(2).max(120),
  customerEmail: z.string().email().max(160),
  customerPhone: z.string().min(7).max(50),
  serviceRequested: z.string().min(3).max(200),
  datesOrTimeline: z.string().min(2).max(100),
  partySizeOrDetails: z.string().max(200).optional().nullable(),
  specialRequests: z.string().max(500).optional().nullable(),
});

app.post('/api/businesses/:id/inquiry', rateLimit(10, 60 * 1000), async (req, res) => {
  const businessId = Number(req.params.id);
  if (!Number.isInteger(businessId) || businessId <= 0) {
    return res.status(400).json({ error: 'Invalid business ID.' });
  }

  const parsed = businessInquirySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid booking/inquiry payload.' });
  }

  try {
    await ensureBusinessMarketplaceSeed();
    const [biz] = await db.select().from(businessDirectory).where(eq(businessDirectory.id, businessId)).limit(1);
    if (!biz) {
      return res.status(404).json({ error: 'Business profile not found.' });
    }

    const data = parsed.data;
    const [booking] = await db
      .insert(businessBookings)
      .values({
        businessId,
        customerName: sanitizeUntrustedText(data.customerName, 120),
        customerEmail: data.customerEmail.trim().toLowerCase(),
        customerPhone: sanitizeUntrustedText(data.customerPhone, 50),
        serviceRequested: sanitizeUntrustedText(data.serviceRequested, 200),
        datesOrTimeline: sanitizeUntrustedText(data.datesOrTimeline, 100),
        partySizeOrDetails: data.partySizeOrDetails ? sanitizeUntrustedText(data.partySizeOrDetails, 200) : null,
        specialRequests: data.specialRequests ? sanitizeUntrustedText(data.specialRequests, 500) : null,
        status: 'inquiry_sent',
        confirmationSource: biz.verificationTier === 'identity_verified' || biz.verificationTier === 'service_verified' ? 'kaku_verified' : 'business_direct',
      })
      .returning();

    res.status(201).json({
      booking,
      message: `Inquiry successfully routed to ${biz.name}. Confirmation type: ${booking.confirmationSource}.`,
    });
  } catch (error) {
    console.error('Business inquiry failed:', error);
    res.status(500).json({ error: 'Failed to submit business inquiry or booking request.' });
  }
});

const aiBusinessSearchSchema = z.object({
  prompt: z.string().min(3).max(500),
});

app.post('/api/businesses/ai-search', rateLimit(20, 60 * 1000), async (req, res) => {
  const parsed = aiBusinessSearchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please enter a valid discovery prompt between 3 and 500 characters.' });
  }

  try {
    const result = await searchBusinessesWithAI(parsed.data.prompt);
    res.json(result);
  } catch (error) {
    console.error('AI business search failed:', error);
    res.status(500).json({ error: 'Failed to process AI business discovery query.' });
  }
});

const aiResearchSchema = z.object({
  question: z.string().min(3).max(1000),
  language: z.enum(['en', 'am', 'om']).default('en'),
  useWebGrounding: z.boolean().default(true),
});

app.post(
  '/api/ai/research',
  rateLimit(20, 60 * 1000),
  optionalAuth,
  async (req: AuthRequest, res) => {
    const parsed = aiResearchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Please enter a clear question between 3 and 1,000 characters.',
      });
    }

    try {
      await ensureInitialSeed();
      const started = Date.now();
      const { question, language, useWebGrounding } = parsed.data;

      // Enforce per-user daily quota when authenticated
      if (req.dbUser) {
        const today = new Date().toISOString().slice(0, 10);
        const usedToday = req.dbUser.lastQueryDate === today ? req.dbUser.queriesUsedToday : 0;
        if (usedToday >= req.dbUser.dailyQueryLimit) {
          return res.status(429).json({
            error: `Daily limit (${req.dbUser.dailyQueryLimit} queries) reached for tier ${req.dbUser.tier}.`,
          });
        }
        await db
          .update(users)
          .set({
            queriesUsedToday: usedToday + 1,
            lastQueryDate: today,
          })
          .where(eq(users.id, req.dbUser.id));
      }

      const queryEmbedding = await aiProvider.generateEmbedding(question);
      const graphRetrieval = await retrieveCrossDomainEvidence(question, queryEmbedding, 8, true);
      // OpenAlex adds scholarly discovery candidates. They remain UNVERIFIED and
      // are never inserted into the public knowledge base automatically.
      const scholarlyCandidates = await discoverOpenAlexWorks(question, 5);
      const evidence = [...graphRetrieval.evidence, ...scholarlyCandidates];

      const result = await aiProvider.researchEthiopia({
        question,
        language,
        evidence,
        useWebGrounding,
        matchedEntities: graphRetrieval.matchedEntities,
        graphRelationships: graphRetrieval.graphRelationships,
        evidenceClassificationCounts: graphRetrieval.evidenceClassificationCounts,
        coverageGaps: graphRetrieval.coverageGaps,
      });

      const latencyMs = Date.now() - started;

      await db.insert(aiQueries).values({
        userUid: req.dbUser?.uid || null,
        language,
        question: sanitizeUntrustedText(question, 500),
        domainDetected: result.domainDetected,
        citationsCount: result.citations.length,
        usedWebGrounding: result.usedWebGrounding,
        latencyMs,
      });

      res.json({
        ...result,
        latencyMs,
        evidenceMatchedCount: evidence.length,
      });
    } catch (error) {
      console.error('AI research failed:', error);
      const status = error instanceof AiServiceError ? error.statusCode : 500;
      const message =
        error instanceof AiServiceError
          ? error.message
          : 'Unable to process AI research request right now.';
      res.status(status).json({ error: message });
    }
  }
);

app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  res.json({ user: req.dbUser });
});

app.get(
  '/api/admin/dashboard',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (_req: AuthRequest, res) => {
    try {
      await ensureInitialSeed();
      const [allSources, jobs, pendingRecords, disputedRecords, allProjects, recentQueries, logs, announcements] =
        await Promise.all([
          db.select().from(sources).orderBy(desc(sources.reliabilityScore)),
          db.select().from(ingestionJobs).orderBy(desc(ingestionJobs.startedAt)).limit(25),
          db
            .select()
            .from(knowledgeRecords)
            .where(and(
              ne(knowledgeRecords.reviewStatus, 'archived'),
              or(
                eq(knowledgeRecords.reviewStatus, 'pending_review'),
                eq(knowledgeRecords.verificationStatus, 'PENDING'),
                eq(knowledgeRecords.verificationStatus, 'UNVERIFIED')
              )
            ))
            .orderBy(desc(knowledgeRecords.collectedAt))
            .limit(30),
          db
            .select()
            .from(knowledgeRecords)
            .where(eq(knowledgeRecords.verificationStatus, 'DISPUTED'))
            .orderBy(desc(knowledgeRecords.collectedAt))
            .limit(20),
          db.select().from(nationalProjects),
          db.select().from(aiQueries).orderBy(desc(aiQueries.createdAt)).limit(20),
          db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(30),
          db.select().from(knowledgeRecords)
            .where(and(
              eq(knowledgeRecords.recordType, 'official_announcement'),
              eq(knowledgeRecords.reviewStatus, 'published'),
              ne(knowledgeRecords.dataOrigin, 'seed_reference')
            ))
            .orderBy(desc(knowledgeRecords.publishedAt), desc(knowledgeRecords.id))
            .limit(50),
        ]);

      res.json({
        sources: allSources,
        jobs,
        pendingRecords,
        disputedRecords,
        projects: allProjects,
        recentQueries,
        auditLogs: logs,
        announcements,
      });
    } catch (error) {
      console.error('Admin dashboard load failed:', error);
      res.status(500).json({ error: 'Failed to load editorial administration console.' });
    }
  }
);

const createSourceSchema = z.object({
  name: z.string().min(2).max(120),
  domain: z.string().min(3).max(120),
  feedUrl: z.string().url().refine(isSafeHttpUrl, 'Must be a valid public http/https URL'),
  category: z.enum([
    'official_ethiopian',
    'independent_ethiopian',
    'international_media',
    'international_org',
    'research_industry',
    'tourism',
  ]),
  country: z.string().min(2).max(80),
  language: z.string().min(2).max(10).default('en'),
  publisher: z.string().min(2).max(120),
  sourceType: z.enum(['api', 'rss', 'web_public', 'institutional_report']),
  reliabilityScore: z.number().int().min(10).max(100).optional().nullable(),
  integrationMethod: z.string().min(2).max(160),
  accessNotes: z.string().min(2).max(300),
  collectionFrequencyMinutes: z.number().int().min(15).max(10080).default(360),
});

app.post(
  '/api/admin/sources',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const parsed = createSourceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid source payload' });
    }

    try {
      const reliabilityTier = parsed.data.reliabilityScore == null
        ? 'not_assessed'
        : parsed.data.reliabilityScore >= 90
          ? 'official'
          : parsed.data.reliabilityScore >= 80
            ? 'high'
            : 'moderate';

      const [created] = await db
        .insert(sources)
        .values({
          ...parsed.data,
          reliabilityTier,
          isActive: true,
        })
        .returning();

      await recordAudit(req.dbUser, 'CREATE_SOURCE', 'source', String(created.id), {
        domain: created.domain,
      });

      res.status(201).json({ source: created });
    } catch (error) {
      console.error('Failed to add source:', error);
      res.status(500).json({ error: 'Unable to register source (domain may already exist).' });
    }
  }
);

app.patch(
  '/api/admin/sources/:id',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid source ID.' });
    }

    const patchSchema = z.object({
      isActive: z.boolean().optional(),
      collectionFrequencyMinutes: z.number().int().min(15).max(10080).optional(),
      reliabilityScore: z.number().int().min(10).max(100).optional(),
    });
    const parsed = patchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid update parameters.' });
    }

    try {
      const [updated] = await db
        .update(sources)
        .set(parsed.data)
        .where(eq(sources.id, id))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: 'Source not found.' });
      }
      await recordAudit(req.dbUser, 'UPDATE_SOURCE', 'source', String(id), parsed.data);
      res.json({ source: updated });
    } catch (error) {
      console.error('Update source failed:', error);
      res.status(500).json({ error: 'Failed to update source.' });
    }
  }
);

app.post(
  '/api/admin/sources/:id/collect',
  rateLimit(10, 60 * 1000),
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid source ID.' });
    }

    try {
      const job = await runSourceCollection(id, 'manual_sync');
      await recordAudit(req.dbUser, 'RUN_SOURCE_COLLECTION', 'source', String(id), {
        jobId: job.id,
        status: job.status,
        itemsInserted: job.itemsInserted,
      });
      res.json({ job });
    } catch (error) {
      console.error('Manual source collection error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Collection execution failed.',
      });
    }
  }
);

app.post(
  '/api/admin/collect-all',
  rateLimit(4, 60 * 1000),
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    try {
      const activeSources = await db
        .select()
        .from(sources)
        .where(eq(sources.isActive, true));

      const jobs = [];
      for (const src of activeSources) {
        const job = await runSourceCollection(src.id, 'manual_sync');
        jobs.push(job);
      }

      await recordAudit(req.dbUser, 'RUN_BATCH_COLLECTION', 'system', 'collector', {
        sourcesProcessed: jobs.length,
      });

      res.json({ jobs });
    } catch (error) {
      console.error('Batch collection failed:', error);
      res.status(500).json({ error: 'Batch collection failed.' });
    }
  }
);

// Scale-to-zero external cron endpoint (Cloud Scheduler / managed worker)
app.post('/api/cron/collect', rateLimit(10, 60 * 1000), async (req, res) => {
  const expectedSecret = process.env.KAKU_CRON_SECRET || '';
  if (!expectedSecret) {
    return res.status(503).json({
      error: 'KAKU_CRON_SECRET is not configured on this server.',
    });
  }

  const provided =
    (typeof req.headers['x-cron-secret'] === 'string' ? req.headers['x-cron-secret'] : '') ||
    (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : '');

  const expectedBuf = Buffer.from(expectedSecret);
  const providedBuf = Buffer.from(provided);
  const authorized =
    expectedBuf.length === providedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!authorized) {
    return res.status(401).json({ error: 'Unauthorized cron trigger.' });
  }

  try {
    await ensureInitialSeed();
    const forceAll = req.query.force === 'true';
    const jobs = forceAll
      ? await (async () => {
          const active = await db.select().from(sources).where(eq(sources.isActive, true));
          const results = [];
          for (const s of active) {
            results.push(await runSourceCollection(s.id, 'cron_sync'));
          }
          return results;
        })()
      : await runDueSources('cron_sync');

    res.json({
      status: 'ok',
      jobsExecuted: jobs.length,
      completed: jobs.filter((j) => j.status === 'completed').length,
      failed: jobs.filter((j) => j.status === 'failed').length,
      jobs,
    });
  } catch (error) {
    console.error('Cron collection failed:', error);
    res.status(500).json({ error: 'Cron collection execution failed.' });
  }
});

const verifyKnowledgeSchema = z.object({
  verificationStatus: z.enum([
    'VERIFIED',
    'CORROBORATED',
    'PUBLISHED',
    'PENDING',
    'DISPUTED',
    'OUTDATED',
    'UNVERIFIED',
  ]),
  reviewStatus: z.enum(['draft', 'pending_review', 'published', 'archived']),
  changeReason: z.string().min(5).max(500),
  sourceUrl: z.string().url().refine(isSafeHttpUrl, 'Must be a valid public http/https URL').optional(),
  sourcePublisher: z.string().min(2).max(180).optional(),
  publishedAt: z.string().refine(isCalendarDate, 'Must be a valid YYYY-MM-DD publication date').optional(),
  geographicCoverage: z.string().min(2).max(160).optional(),
});

app.patch(
  '/api/admin/knowledge/:id/verify',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid record ID.' });
    }
    const parsed = verifyKnowledgeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid verification payload.' });
    }

    try {
      const [existing] = await db.select().from(knowledgeRecords)
        .where(eq(knowledgeRecords.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Knowledge record not found.' });

      const promoting = parsed.data.verificationStatus === 'VERIFIED' ||
        parsed.data.verificationStatus === 'CORROBORATED';
      if (promoting && (!parsed.data.sourceUrl || !parsed.data.sourcePublisher ||
        !parsed.data.publishedAt || !parsed.data.geographicCoverage)) {
        return res.status(400).json({
          error: 'Verification requires a new source URL, publisher, publication date and geographic scope.',
        });
      }

      const updated = await reviseNationalMemoryRecord(id, {
        verificationStatus: parsed.data.verificationStatus,
        reviewStatus: parsed.data.reviewStatus,
        changeType: promoting ? 'source_corroboration' : 'status_update',
        changeReason: parsed.data.changeReason,
        sourceUrl: parsed.data.sourceUrl,
        sourcePublisher: parsed.data.sourcePublisher,
        publishedAt: parsed.data.publishedAt,
        geographicCoverage: parsed.data.geographicCoverage,
      }, req.dbUser?.email || 'editor');

      await recordAudit(req.dbUser, 'VERIFY_KNOWLEDGE', 'knowledge_record', String(id), parsed.data);
      res.json({ result: updated });
    } catch (error) {
      console.error('Verify knowledge failed:', error);
      res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update knowledge verification.' });
    }
  }
);

const createKnowledgeSchema = z.object({
  title: z.string().min(5).max(240),
  summary: z.string().min(20).max(600),
  content: z.string().min(40).max(5000),
  domain: z.enum([
    'discovery',
    'economy',
    'business',
    'investment',
    'tourism',
    'education',
    'health',
    'living',
    'news',
    'infrastructure',
    'government',
    'agriculture',
  ]),
  recordType: z.enum(['briefing', 'news', 'analysis', 'official_announcement', 'dataset', 'guide']),
  verificationStatus: z.enum(['PUBLISHED', 'PENDING', 'DISPUTED', 'UNVERIFIED']),
  region: z.string().min(2).max(100).optional().nullable(),
  geographicCoverage: z.string().min(2).max(160),
  sourceName: z.string().min(2).max(180),
  sourceUrl: z.string().url().refine(isSafeHttpUrl, 'Must be a valid public URL'),
  publishedAt: z.string().refine(isCalendarDate, 'Must be a valid YYYY-MM-DD publication date'),
});

app.post(
  '/api/admin/knowledge',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const parsed = createKnowledgeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid record data' });
    }

    try {
      const result = await createNationalMemoryRecord({
        title: parsed.data.title,
        summary: parsed.data.summary,
        content: parsed.data.content,
        domain: parsed.data.domain,
        recordType: parsed.data.recordType,
        verificationStatus: parsed.data.verificationStatus,
        region: parsed.data.region,
        geographicCoverage: parsed.data.geographicCoverage,
        sourceName: parsed.data.sourceName,
        sourceUrl: parsed.data.sourceUrl,
        publishedAt: parsed.data.publishedAt,
        dataOrigin: 'editorial_curated',
        actorEmail: req.dbUser?.email || 'editor',
      });
      const created = result.record;

      await recordAudit(req.dbUser, 'CREATE_KNOWLEDGE', 'knowledge_record', String(created.id), {
        title: created.title,
      });

      res.status(result.duplicateDetected ? 200 : 201).json({
        record: created,
        duplicateDetected: result.duplicateDetected,
      });
    } catch (error) {
      console.error('Create knowledge record failed:', error);
      res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to publish knowledge record.' });
    }
  }
);

const updateProjectSchema = z.object({
  status: z.enum([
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
  ]),
  verificationStatus: z.enum(['VERIFIED', 'CORROBORATED', 'PUBLISHED', 'PENDING', 'DISPUTED']),
  completionSummary: z.string().max(1000).optional(),
  disputeNotes: z.string().max(1000).nullable().optional(),
  targets: z.string().max(1000).nullable().optional(),
  reportedOutcomes: z.string().max(1000).nullable().optional(),
  verifiedResults: z.string().max(1000).nullable().optional(),
  policyAlignment: z.string().max(500).nullable().optional(),
  changeReason: z.string().max(500).optional(),
  sourceUrl: z.string().url().refine(isSafeHttpUrl, 'Must be a valid public http/https URL'),
  sourcePublisher: z.string().min(2).max(180),
  sourcePublishedAt: z.string().refine(isCalendarDate, 'Must be a valid YYYY-MM-DD publication date'),
  geographicScope: z.string().min(2).max(160),
});

app.patch(
  '/api/admin/projects/:id',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }

    const parsed = updateProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project update payload.' });
    }

    try {
      const result = await updateObservatoryProjectWithHistory(
        id,
        {
          ...parsed.data,
          sourceUrl: parsed.data.sourceUrl.trim(),
        },
        req.dbUser?.email || 'editor'
      );

      if (!result) {
        return res.status(404).json({ error: 'Project not found.' });
      }

      await recordAudit(req.dbUser, 'UPDATE_PROJECT', 'national_project', String(id), parsed.data);
      res.json({ project: result.project, historyEntry: result.historyEntry });
    } catch (error) {
      console.error('Update project failed:', error);
      res.status(500).json({ error: 'Failed to update project status.' });
    }
  }
);

app.get(
  '/api/admin/users',
  requireAuth,
  requireRole(['admin']),
  async (_req: AuthRequest, res) => {
    try {
      const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
      res.json({ users: allUsers });
    } catch (error) {
      console.error('Failed to list users:', error);
      res.status(500).json({ error: 'Failed to retrieve users.' });
    }
  }
);

app.patch(
  '/api/admin/users/:id',
  requireAuth,
  requireRole(['admin']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }

    const schema = z.object({
      role: z.enum(['public', 'analyst', 'editor', 'admin']).optional(),
      tier: z
        .enum([
          'KAKU_PUBLIC',
          'KAKU_PRO',
          'KAKU_BUSINESS',
          'KAKU_TRADE',
          'KAKU_INVESTMENT',
          'KAKU_ENTERPRISE',
        ])
        .optional(),
      dailyQueryLimit: z.number().int().min(5).max(10000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid user update payload.' });
    }
    if (req.dbUser && req.dbUser.id === id && parsed.data.role && parsed.data.role !== 'admin') {
      return res.status(400).json({ error: 'Administrators cannot remove their own admin role.' });
    }

    try {
      const [updated] = await db
        .update(users)
        .set(parsed.data)
        .where(eq(users.id, id))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: 'User not found.' });
      }

      await recordAudit(req.dbUser, 'UPDATE_USER_ACCESS', 'user', String(id), parsed.data);
      res.json({ user: updated });
    } catch (error) {
      console.error('Update user failed:', error);
      res.status(500).json({ error: 'Failed to update user permissions.' });
    }
  }
);

const reviewClaimSchema = z.object({
  confidenceStatus: z.enum([
    'VERIFIED',
    'CORROBORATED',
    'PUBLISHED',
    'PENDING',
    'DISPUTED',
    'OUTDATED',
    'UNVERIFIED',
  ]),
  reviewNotes: z.string().min(4).max(500),
});

app.patch(
  '/api/admin/claims/:id/review',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid claim ID.' });
    }
    const parsed = reviewClaimSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid claim review payload.' });
    }
    try {
      const [existing] = await db.select().from(claimEvidence).where(eq(claimEvidence.id, id)).limit(1);
      if (!existing) {
        return res.status(404).json({ error: 'Claim evidence item not found.' });
      }
      const [parentRecord] = await db.select().from(knowledgeRecords)
        .where(eq(knowledgeRecords.id, existing.knowledgeRecordId)).limit(1);
      if (!parentRecord) {
        return res.status(404).json({ error: 'Parent knowledge record not found.' });
      }
      if (['VERIFIED', 'CORROBORATED', 'PUBLISHED'].includes(parsed.data.confidenceStatus)) {
        assertFactualProvenance({
          sourceUrl: existing.sourceUrl,
          sourcePublisher: existing.sourcePublisher,
          publishedAt: existing.publishedDate,
          geographicScope: parentRecord.geographicCoverage,
        });
        assertFactualProvenance({
          sourceUrl: parentRecord.sourceUrl,
          sourcePublisher: parentRecord.sourceName,
          publishedAt: parentRecord.publishedAt,
          geographicScope: parentRecord.geographicCoverage,
        });
      }
      const nextHistory = [
        ...(Array.isArray(existing.verificationHistory) ? existing.verificationHistory : []),
        {
          status: parsed.data.confidenceStatus,
          reviewedBy: req.dbUser?.email || 'editor',
          note: parsed.data.reviewNotes,
          date: new Date().toISOString().slice(0, 10),
        },
      ];
      const [updated] = await db
        .update(claimEvidence)
        .set({
          confidenceStatus: parsed.data.confidenceStatus,
          humanReviewedBy: req.dbUser?.email || 'editor',
          reviewNotes: parsed.data.reviewNotes,
          verifiedDate: new Date().toISOString().slice(0, 10),
          verificationHistory: nextHistory,
        })
        .where(eq(claimEvidence.id, id))
        .returning();

      await recordAudit(req.dbUser, 'REVIEW_CLAIM', 'claim_evidence', String(id), parsed.data);
      res.json({ claim: updated });
    } catch (error) {
      console.error('Claim review failed:', error);
      res.status(500).json({ error: 'Failed to record claim editorial review.' });
    }
  }
);

const createCommercialListingSchema = z.object({
  name: z.string().min(3).max(160),
  listingType: z.enum([
    'business_directory',
    'exporter_supplier',
    'research_report',
    'dataset_api',
    'sponsored_placement',
  ]),
  tierRequired: z.enum([
    'KAKU_PUBLIC',
    'KAKU_PRO',
    'KAKU_BUSINESS',
    'KAKU_TRADE',
    'KAKU_INVESTMENT',
    'KAKU_ENTERPRISE',
  ]),
  sector: z.string().min(2).max(100),
  region: z.string().min(2).max(100),
  summary: z.string().min(10).max(500),
  websiteUrl: z.string().url().refine(isSafeHttpUrl, 'Must be a valid public URL').optional(),
  sourcePublisher: z.string().min(2).max(180),
  sourceUrl: z.string().url().refine(isSafeHttpUrl, 'Must be a valid public URL'),
  sourcePublishedAt: z.string().refine(isCalendarDate, 'Must be a valid YYYY-MM-DD publication date'),
  geographicScope: z.string().min(2).max(160),
  isSponsored: z.boolean().default(false),
  disclosureLabel: z.string().min(4).max(160).optional(),
});

app.post(
  '/api/admin/commercial/listings',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const parsed = createCommercialListingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid listing payload.' });
    }
    try {
      const slug = `${slugify(parsed.data.name)}-${sha256(parsed.data.name).slice(0, 6)}`;
      const disclosureLabel =
        parsed.data.disclosureLabel ||
        (parsed.data.isSponsored
          ? 'Sponsored Placement · Separate from factual rankings'
          : 'Submitted Listing · Pending Evidence Review');
      const [created] = await db
        .insert(commercialListings)
        .values({
          name: parsed.data.name,
          listingType: parsed.data.listingType,
          tierRequired: parsed.data.tierRequired,
          sector: parsed.data.sector,
          region: parsed.data.region,
          summary: parsed.data.summary,
          websiteUrl: parsed.data.websiteUrl || null,
          isSponsored: parsed.data.isSponsored,
          sourceName: parsed.data.sourcePublisher,
          sourceUrl: parsed.data.sourceUrl,
          sourcePublishedAt: parsed.data.sourcePublishedAt,
          geographicScope: parsed.data.geographicScope,
          slug,
          disclosureLabel,
          status: 'pending_review',
          verificationStatus: 'UNVERIFIED',
          dataOrigin: 'admin_submitted',
        })
        .returning();
      await recordAudit(req.dbUser, 'CREATE_COMMERCIAL_LISTING', 'commercial_listing', String(created.id), {
        listingType: created.listingType,
        isSponsored: created.isSponsored,
      });
      res.status(201).json({ listing: created });
    } catch (error) {
      console.error('Create commercial listing failed:', error);
      res.status(500).json({ error: 'Failed to create commercial listing.' });
    }
  }
);


app.get(
  '/api/admin/commercial/listings',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (_req: AuthRequest, res) => {
    try {
      const listings = await db.select().from(commercialListings)
        .orderBy(desc(commercialListings.createdAt), desc(commercialListings.id))
        .limit(200);
      res.json({ listings });
    } catch (error) {
      console.error('Admin commercial listings load failed:', error);
      res.status(500).json({ error: 'Failed to load commercial listing management queue.' });
    }
  }
);

const reviewCommercialListingSchema = z.object({
  status: z.enum(['pending_review', 'active', 'rejected', 'archived']),
  reviewNotes: z.string().min(4).max(500),
});

app.patch(
  '/api/admin/commercial/listings/:id',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid commercial listing ID.' });
    }
    const parsed = reviewCommercialListingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid listing review action.' });
    }
    try {
      const [existing] = await db.select().from(commercialListings)
        .where(eq(commercialListings.id, id)).limit(1);
      if (!existing) {
        return res.status(404).json({ error: 'Commercial listing not found.' });
      }
      if (parsed.data.status === 'active') {
        try {
          assertFactualProvenance({
            sourceUrl: existing.sourceUrl,
            sourcePublisher: existing.sourceName,
            publishedAt: existing.sourcePublishedAt,
            geographicScope: existing.geographicScope,
          });
        } catch {
          return res.status(400).json({
            error: 'Publication is blocked until source URL, publisher, valid publication date and geographic scope are complete.',
          });
        }
        if (!existing.sourceUrl || !isSafeHttpUrl(existing.sourceUrl)) {
          return res.status(400).json({ error: 'Publication requires a valid public evidence URL.' });
        }
      }

      const nextVerificationStatus = parsed.data.status === 'active'
        ? 'PUBLISHED'
        : existing.verificationStatus;
      const [updated] = await db.update(commercialListings)
        .set({
          status: parsed.data.status,
          verificationStatus: nextVerificationStatus,
        })
        .where(eq(commercialListings.id, id))
        .returning();

      await recordAudit(
        req.dbUser,
        'REVIEW_COMMERCIAL_LISTING',
        'commercial_listing',
        String(id),
        {
          reviewNotes: parsed.data.reviewNotes,
          before: existing,
          after: updated,
          publicationClassification: parsed.data.status === 'active'
            ? 'source_reported_published_not_independently_verified'
            : undefined,
        }
      );
      res.json({ listing: updated });
    } catch (error) {
      console.error('Commercial listing review failed:', error);
      res.status(500).json({ error: 'Failed to update commercial listing review status.' });
    }
  }
);

app.get(
  '/api/admin/submissions',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (_req: AuthRequest, res) => {
    try {
      const items = await db
        .select()
        .from(communitySubmissions)
        .orderBy(desc(communitySubmissions.createdAt))
        .limit(100);
      res.json({ submissions: items });
    } catch (error) {
      console.error('Admin submissions load failed:', error);
      res.status(500).json({ error: 'Failed to load community submissions queue.' });
    }
  }
);

const reviewSubmissionSchema = z.object({
  status: z.enum(['pending_review', 'approved', 'rejected']),
  reviewerNotes: z.string().max(500).optional().nullable(),
});

app.patch(
  '/api/admin/submissions/:id',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid submission ID.' });
    }
    const parsed = reviewSubmissionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid submission review payload.' });
    }

    try {
      const [existingSubmission] = await db.select().from(communitySubmissions)
        .where(eq(communitySubmissions.id, id)).limit(1);
      if (!existingSubmission) {
        return res.status(404).json({ error: 'Submission not found.' });
      }

      if (parsed.data.status === 'approved') {
        if (existingSubmission.submissionType === 'business_listing') {
          return res.status(400).json({
            error: 'Business listings must pass the dedicated business verification workflow; this contribution queue cannot publish them.',
          });
        }
        const missingEvidence = [
          !existingSubmission.sourceUrl || !isSafeHttpUrl(existingSubmission.sourceUrl) ? 'source URL' : null,
          !existingSubmission.sourcePublisher?.trim() ? 'publisher' : null,
          !existingSubmission.sourcePublishedAt || !isCalendarDate(existingSubmission.sourcePublishedAt) ? 'publication date' : null,
          !existingSubmission.geographicScope?.trim() ? 'geographic scope' : null,
        ].filter(Boolean);
        if (missingEvidence.length) {
          return res.status(400).json({
            error: `Cannot approve this factual contribution: missing ${missingEvidence.join(', ')}.`,
          });
        }
        await createNationalMemoryRecord({
          title: existingSubmission.title,
          summary: existingSubmission.summary,
          content: existingSubmission.summary,
          domain: existingSubmission.domain,
          recordType: 'briefing',
          verificationStatus: 'PUBLISHED',
          region: existingSubmission.region,
          geographicCoverage: existingSubmission.geographicScope!,
          issuingInstitution: existingSubmission.sourcePublisher!,
          sourceName: existingSubmission.sourcePublisher!,
          sourceUrl: existingSubmission.sourceUrl!,
          publishedAt: existingSubmission.sourcePublishedAt!,
          dataOrigin: 'approved_contribution',
          actorEmail: req.dbUser?.email || 'editor',
        });
      }

      const [updated] = await db
        .update(communitySubmissions)
        .set({
          status: parsed.data.status,
          reviewerNotes: parsed.data.reviewerNotes
            ? sanitizeUntrustedText(parsed.data.reviewerNotes, 500)
            : null,
          reviewedBy: req.dbUser?.email || 'editor',
          reviewedAt: new Date(),
        })
        .where(eq(communitySubmissions.id, id))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: 'Submission not found.' });
      }

      await recordAudit(req.dbUser, 'REVIEW_SUBMISSION', 'community_submission', String(id), {
        status: parsed.data.status,
      });

      res.json({ submission: updated });
    } catch (error) {
      console.error('Review submission failed:', error);
      res.status(500).json({ error: 'Failed to update submission status.' });
    }
  }
);

app.post(
  '/api/admin/qa/run-evaluation',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    try {
      await ensureInitialSeed();
      const results = [];
      for (const question of BENCHMARK_QUESTIONS) {
        const evidence = await retrieveEthiopianEvidence(question, null, 4);
        results.push({
          question,
          matchedCount: evidence.length,
          topSources: evidence.map((e) => ({
            title: e.title,
            sourceName: e.sourceName,
            verificationStatus: e.verificationStatus,
            publishedAt: e.publishedAt,
          })),
          passedRetrieval: evidence.length > 0,
        });
      }

      const passCount = results.filter((r) => r.passedRetrieval).length;
      await recordAudit(req.dbUser, 'RUN_QA_EVALUATION', 'system', 'rag_benchmark', {
        passed: passCount,
        total: results.length,
      });

      res.json({
        passed: passCount,
        total: results.length,
        results,
      });
    } catch (error) {
      console.error('QA evaluation failed:', error);
      res.status(500).json({ error: 'Failed to execute QA benchmark.' });
    }
  }
);

app.get('/api/competitive-matrix', (_req, res) => {
  try {
    res.json({ matrix: getCompetitiveCapabilityMatrix() });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load competitive matrix.' });
  }
});

app.get('/api/market-intelligence', async (req, res) => {
  try {
    await ensureInitialSeed();
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;
    const region = typeof req.query.region === 'string' ? req.query.region.trim() : undefined;
    const prices = await getMarketIntelligencePrices({ category, region });
    res.json({
      prices,
      nationalAverageWarning:
        'Single-market, corridor, and distributor-quoted entries carry explicit collectionMethod, sampleSize, and priceScope metadata and MUST NOT be interpreted as official national averages.',
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load market intelligence prices.' });
  }
});

app.get('/api/opportunity-radar', async (_req, res) => {
  try {
    const leads = await getOpportunityRadarLeads();
    res.json({ leads });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load opportunity radar leads.' });
  }
});

app.get('/api/rfqs', async (_req, res) => {
  try {
    const rfqs = await getRfqs();
    res.json({ rfqs });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load RFQs.' });
  }
});

const createRfqSchema = z.object({
  buyerName: z.string().min(2).max(100),
  buyerEmail: z.string().email(),
  buyerPhone: z.string().min(7).max(30),
  category: z.string().min(2).max(100),
  title: z.string().min(3).max(160),
  requirements: z.string().min(10).max(1000),
  specifications: z.record(z.string(), z.any()).optional(),
  budget: z.string().max(100).optional(),
  deliveryLocation: z.string().min(2).max(100),
  deadline: z.string().min(4).max(50),
});

app.post('/api/rfqs', optionalAuth, rateLimit(5, 60 * 1000, { scope: 'rfq-create-ip', identity: 'ip' }), rateLimit(3, 60 * 1000, { scope: 'rfq-create-user', identity: 'user' }), async (req, res) => {
  const parsed = createRfqSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid RFQ payload.' });
  }
  try {
    const created = await createRfq(parsed.data);
    res.status(201).json({ rfq: toPublicRfq(created) });
  } catch (error) {
    if (error instanceof Error && error.message === 'RFQ_DEADLINE_INVALID_OR_EXPIRED') {
      return res.status(400).json({ error: 'Provide a valid future RFQ deadline.' });
    }
    console.error('Create RFQ failed:', error);
    res.status(500).json({ error: 'Failed to submit RFQ.' });
  }
});

const addQuoteSchema = z.object({
  supplierId: z.number().int().positive(),
  price: z.string().min(1).max(100),
  quantity: z.string().min(1).max(100),
  specifications: z.string().min(2).max(500),
  deliveryTerms: z.string().min(2).max(200),
  warranty: z.string().min(2).max(100),
  validityPeriod: z.string().min(2).max(100),
});

app.post('/api/rfqs/:id/quote', requireAuth, rateLimit(20, 60 * 1000, { scope: 'rfq-quote-ip', identity: 'ip' }), rateLimit(10, 60 * 1000, { scope: 'rfq-quote-user', identity: 'user' }), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid RFQ ID.' });
  }
  const parsed = addQuoteSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid quotation payload.' });
  }
  try {
    if (!req.dbUser || !(await hasBusinessWorkspaceRoleAccess(parsed.data.supplierId, req.dbUser.uid, ['business_owner', 'business_manager']))) {
      return res.status(403).json({ error: 'Only an authorized member of the supplying business can submit its quotation.' });
    }
    const updated = await addQuotationToRfq(id, parsed.data);
    res.json({ rfq: toPublicRfq(updated) });
  } catch (error) {
    const code = error instanceof Error ? error.message : '';
    const conflictMessages: Record<string, string> = {
      RFQ_NOT_FOUND: 'RFQ not found.',
      RFQ_NOT_OPEN: 'This RFQ is no longer accepting quotations.',
      RFQ_DEADLINE_PASSED: 'The RFQ deadline has passed.',
      SUPPLIER_NOT_FOUND: 'Supplier business not found.',
      SUPPLIER_ALREADY_QUOTED: 'This supplier has already submitted a quotation for this RFQ.',
      RFQ_QUOTATION_CONFLICT: 'The quotation could not be accepted because the RFQ changed. Please refresh and try again.',
    };
    if (conflictMessages[code]) {
      const status = code === 'RFQ_NOT_FOUND' || code === 'SUPPLIER_NOT_FOUND' ? 404 : 409;
      return res.status(status).json({ error: conflictMessages[code] });
    }
    if (code === 'RFQ_DEADLINE_INVALID_OR_EXPIRED') {
      return res.status(400).json({ error: 'Provide a valid future RFQ deadline.' });
    }
    console.error('Add quotation failed:', error);
    res.status(500).json({ error: 'Failed to submit quotation.' });
  }
});

app.get('/api/businesses/:id/verification', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid business ID.' });
  }
  try {
    const verification = await getBusinessVerification(id);
    res.json({ verification });
  } catch (error) {
    console.error('Get business verification failed:', error);
    res.status(500).json({ error: 'Failed to load business verification record.' });
  }
});

// 10 Verification Dimensions
app.get('/api/businesses/:id/dimensions', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid business ID.' });
  }
  try {
    const dimensions = await getBusinessVerificationDimensions(id);
    res.json({ dimensions });
  } catch (error) {
    console.error('Get verification dimensions failed:', error);
    res.status(500).json({ error: 'Failed to load verification dimensions.' });
  }
});

app.patch(
  '/api/admin/verification-items/:id',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid verification item ID.' });
    }
    const updateSchema = z.object({
      status: z.enum([
        'not_submitted',
        'submitted',
        'under_review',
        'verified',
        'rejected',
        'expired',
        'suspended',
        'requires_revalidation',
      ]),
      reviewNotes: z.string().max(500).optional(),
      expirationDate: z.string().optional(),
      sourcePublisher: z.string().min(2).max(180).optional(),
      sourceUrl: z.string().url().refine(isSafeHttpUrl, 'Must be a valid public http/https URL').optional(),
      sourcePublishedAt: z.string().refine(isCalendarDate, 'Must be a valid YYYY-MM-DD publication date').optional(),
      geographicScope: z.string().min(2).max(160).optional(),
    });
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' });
    }
    try {
      const updated = await updateVerificationDimensionItem(id, {
        status: parsed.data.status,
        reviewNotes: parsed.data.reviewNotes,
        reviewedBy: req.dbUser?.email || 'editor',
        expirationDate: parsed.data.expirationDate,
        sourcePublisher: parsed.data.sourcePublisher,
        sourceUrl: parsed.data.sourceUrl,
        sourcePublishedAt: parsed.data.sourcePublishedAt,
        geographicScope: parsed.data.geographicScope,
      });
      await recordAudit(req.dbUser, 'UPDATE_VERIFICATION_DIMENSION', 'verification_item', String(id), parsed.data);
      res.json({ item: updated });
    } catch (error) {
      console.error('Update verification item failed:', error);
      res.status(500).json({ error: 'Failed to update verification dimension.' });
    }
  }
);

// Fraud & Safety Endpoints
const fraudReportSchema = z.object({
  targetType: z.enum(['business', 'review', 'quotation', 'claim']),
  targetId: z.string().min(1),
  reportType: z.enum(['duplicate_listing', 'suspicious_listing', 'fake_review', 'impersonation', 'customer_complaint']),
  reporterEmail: z.string().email(),
  reporterPhone: z.string().max(30).optional(),
  description: z.string().min(10).max(1000),
  evidenceUrl: z.string().url().optional(),
});

app.post('/api/fraud-reports', rateLimit(5, 60 * 1000), async (req, res) => {
  const parsed = fraudReportSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid fraud report payload.' });
  }
  try {
    const report = await submitFraudReport(parsed.data);
    res.status(201).json({ report });
  } catch (error) {
    console.error('Submit fraud report failed:', error);
    res.status(500).json({ error: 'Failed to submit safety report.' });
  }
});

app.get(
  '/api/admin/fraud-reports',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (_req: AuthRequest, res) => {
    try {
      const reports = await getFraudReports();
      res.json({ reports });
    } catch (error) {
      res.status(500).json({ error: 'Failed to load safety reports.' });
    }
  }
);

app.patch(
  '/api/admin/fraud-reports/:id',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid fraud report ID.' });
    }
    const resolveSchema = z.object({
      status: z.enum(['under_investigation', 'action_taken', 'dismissed']),
      moderatorNotes: z.string().min(5).max(500),
    });
    const parsed = resolveSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid payload.' });
    }
    try {
      const updated = await resolveFraudReport(id, {
        ...parsed.data,
        reviewedBy: req.dbUser?.email || 'editor',
      });
      await recordAudit(req.dbUser, 'RESOLVE_FRAUD_REPORT', 'fraud_report', String(id), parsed.data);
      res.json({ report: updated });
    } catch (error) {
      console.error('Resolve fraud report failed:', error);
      res.status(500).json({ error: 'Failed to resolve safety report.' });
    }
  }
);

// Business Appeals Endpoints
const appealSchema = z.object({
  businessId: z.number().int().positive(),
  appealReason: z.string().min(5).max(200),
  justification: z.string().min(10).max(1000),
  evidenceFiles: z.array(z.string()).optional(),
});

app.post('/api/business-appeals', rateLimit(5, 60 * 1000), async (req, res) => {
  const parsed = appealSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid appeal payload.' });
  }
  try {
    const appeal = await submitBusinessAppeal(parsed.data);
    res.status(201).json({ appeal });
  } catch (error) {
    console.error('Submit appeal failed:', error);
    res.status(500).json({ error: 'Failed to submit business appeal.' });
  }
});

app.get(
  '/api/admin/business-appeals',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (_req: AuthRequest, res) => {
    try {
      const appeals = await getBusinessAppeals();
      res.json({ appeals });
    } catch (error) {
      res.status(500).json({ error: 'Failed to load business appeals.' });
    }
  }
);

app.patch(
  '/api/admin/business-appeals/:id',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid appeal ID.' });
    }
    const decisionSchema = z.object({
      status: z.enum(['approved', 'rejected']),
      reviewerNotes: z.string().min(5).max(500),
    });
    const parsed = decisionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid payload.' });
    }
    try {
      const updated = await resolveBusinessAppeal(id, {
        ...parsed.data,
        reviewedBy: req.dbUser?.email || 'editor',
      });
      await recordAudit(req.dbUser, 'RESOLVE_BUSINESS_APPEAL', 'business_appeal', String(id), parsed.data);
      res.json({ appeal: updated });
    } catch (error) {
      console.error('Resolve appeal failed:', error);
      res.status(500).json({ error: 'Failed to resolve appeal.' });
    }
  }
);

// Duplicate business check
app.get('/api/businesses/check-duplicate', async (req, res) => {
  const name = String(req.query.name || '');
  const phone = String(req.query.phone || '');
  const city = String(req.query.city || '');
  if (!name && !phone) {
    return res.status(400).json({ error: 'Specify name or phone to check duplicate.' });
  }
  try {
    const matches = await detectDuplicateBusinesses(name, phone, city);
    res.json({ duplicatesFound: matches.length > 0, matches });
  } catch (error) {
    res.status(500).json({ error: 'Failed to check duplicates.' });
  }
});

// Business Copilot Workspace
app.get('/api/businesses/:id/workspace', requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid business ID.' });
  }
  try {
    if (!req.dbUser || !(await hasBusinessWorkspaceAccess(id, req.dbUser.uid))) {
      return res.status(403).json({ error: 'You are not authorized to access this business workspace.' });
    }
    const data = await getBusinessWorkspaceData(id, req.dbUser.uid);
    res.json(data);
  } catch (error) {
    console.error('Load workspace failed:', error);
    res.status(500).json({ error: 'Failed to load Business Copilot workspace.' });
  }
});

const createLeadSchema = z.object({
  contactName: z.string().min(2).max(100),
  contactEmail: z.string().email(),
  contactPhone: z.string().min(7).max(30),
  serviceRequested: z.string().min(2).max(200),
  stage: z.enum(['new_lead', 'contacted', 'negotiation', 'won', 'lost']).optional(),
  estimatedValue: z.string().max(100).optional(),
  notes: z.string().max(500).optional(),
});

app.post('/api/businesses/:id/leads', requireAuth, async (req: AuthRequest, res) => {
  const businessId = Number(req.params.id);
  if (!Number.isInteger(businessId) || businessId <= 0) {
    return res.status(400).json({ error: 'Invalid business ID.' });
  }
  const parsed = createLeadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid lead payload.' });
  }
  try {
    if (!req.dbUser || !(await hasBusinessWorkspaceRoleAccess(businessId, req.dbUser.uid, ['business_owner', 'business_manager', 'sales_staff']))) {
      return res.status(403).json({ error: 'You are not authorized to manage leads for this business.' });
    }
    const lead = await createBusinessLead({ businessId, ...parsed.data });
    res.status(201).json({ lead });
  } catch (error) {
    console.error('Create lead failed:', error);
    res.status(500).json({ error: 'Failed to create business lead.' });
  }
});

app.patch('/api/business-leads/:id/stage', requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid lead ID.' });
  }
  const stageSchema = z.object({
    stage: z.enum(['new_lead', 'contacted', 'negotiation', 'won', 'lost']),
    note: z.string().max(300).optional(),
  });
  const parsed = stageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid stage payload.' });
  }
  try {
    if (!req.dbUser || !(await hasLeadWorkspaceRoleAccess(id, req.dbUser.uid, ['business_owner', 'business_manager', 'sales_staff']))) {
      return res.status(403).json({ error: 'You are not authorized to update this lead.' });
    }
    const updated = await updateLeadStage(id, parsed.data.stage, parsed.data.note || '', req.dbUser.email);
    res.json({ lead: updated });
  } catch (error) {
    console.error('Update lead stage failed:', error);
    res.status(500).json({ error: 'Failed to update lead stage.' });
  }
});

// Travel Companion Endpoints
const travelRequestSchema = z.object({
  days: z.number().int().min(1).max(30),
  profile: z.enum(['culture_nature', 'adventure', 'heritage', 'business_leisure']),
  regionsOfInterest: z.array(z.string()).optional(),
  preferredActivities: z.array(z.string()).optional(),
});

app.post('/api/travel/itinerary', rateLimit(10, 60 * 1000), async (req, res) => {
  const parsed = travelRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid itinerary request.' });
  }
  try {
    const itinerary = await generateTravelItinerary(parsed.data);
    res.json(itinerary);
  } catch (error) {
    console.error('Generate itinerary failed:', error);
    res.status(500).json({ error: 'Failed to generate travel itinerary.' });
  }
});

app.get('/api/travel/destinations', async (_req, res) => {
  try {
    const data = await getTravelDestinationsWithBusinesses();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to load destinations.' });
  }
});

// Open Knowledge Contribution Network Endpoints
const contributionSchema = z.object({
  submissionType: z.enum([
    'research_paper',
    'regional_public_data',
    'destination_update',
    'cultural_heritage',
    'business_profile_claim',
  ]),
  domain: z.string().min(2).max(100),
  region: z.string().min(2).max(100),
  title: z.string().min(3).max(200),
  organizationName: z.string().max(160).optional(),
  summary: z.string().min(10).max(1500),
  sourceUrl: z.string().url().optional(),
  sourcePublisher: z.string().min(2).max(160).optional(),
  sourcePublishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  geographicScope: z.string().min(2).max(160).optional(),
  submitterName: z.string().min(2).max(100),
  submitterEmail: z.string().email(),
  contributorRole: z.string().max(100).optional(),
  contentRightsNotice: z.string().max(500).optional(),
});

app.post('/api/knowledge-contributions', rateLimit(10, 60 * 1000), async (req, res) => {
  const parsed = contributionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid contribution payload.' });
  }
  try {
    const item = await submitKnowledgeContribution(parsed.data);
    res.status(201).json({ contribution: item });
  } catch (error) {
    console.error('Submit contribution failed:', error);
    res.status(500).json({ error: 'Failed to record contribution.' });
  }
});

app.get('/api/knowledge-contributions', requireAuth, requireRole(['admin', 'editor']), async (req, res) => {
  const status = req.query.status ? String(req.query.status) : undefined;
  try {
    const contributions = await getKnowledgeContributions(status);
    res.json({ contributions });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load knowledge contributions.' });
  }
});

app.patch(
  '/api/admin/knowledge-contributions/:id',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid contribution ID.' });
    }
    const reviewSchema = z.object({
      status: z.enum(['approved', 'rejected']),
      reviewerNotes: z.string().min(5).max(500),
    });
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid review payload.' });
    }
    try {
      const updated = await reviewKnowledgeContribution(id, {
        ...parsed.data,
        reviewedBy: req.dbUser?.email || 'editor',
      });
      await recordAudit(req.dbUser, 'REVIEW_KNOWLEDGE_CONTRIBUTION', 'knowledge_contribution', String(id), parsed.data);
      res.json({ contribution: updated });
    } catch (error) {
      console.error('Review contribution failed:', error);
      res.status(500).json({ error: 'Failed to update contribution status.' });
    }
  }
);

// Regional Coverage & Payment Strategy Endpoints
app.get('/api/coverage/analytics', async (_req, res) => {
  try {
    const analytics = await getRegionalCoverageAnalytics();
    res.json({ analytics });
  } catch (error) {
    res.status(500).json({ error: 'Failed to compute coverage analytics.' });
  }
});

app.get('/api/coverage/payment-providers', (_req, res) => {
  try {
    res.json({
      ...getEthiopianPaymentProvidersAnalysis(),
      offlineSchema: getOfflineOnboardingSchema(),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load payment analysis.' });
  }
});

// --- Phase 3D: National Memory, Coverage, Cities, National Assets & International Benchmarking ---

app.get('/api/memory', async (req, res) => {
  try {
    await ensureInitialSeed();
    const domain = typeof req.query.domain === 'string' ? req.query.domain.trim() : undefined;
    const classification = typeof req.query.classification === 'string' ? req.query.classification.trim() : undefined;
    const implementationStatus =
      typeof req.query.implementationStatus === 'string' ? req.query.implementationStatus.trim() : undefined;
    const region = typeof req.query.region === 'string' ? req.query.region.trim() : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
    const data = await queryNationalMemory({ domain, classification, implementationStatus, region, q });
    res.json(data);
  } catch (error) {
    console.error('National Memory query failed:', error);
    res.status(500).json({ error: 'Failed to load National Memory timeline.' });
  }
});

app.get('/api/memory/:id/history', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid memory record ID.' });
  }
  try {
    await ensureInitialSeed();
    const detail = await getNationalMemoryRecordWithHistory(id);
    if (!detail || !hasPublicFactualProvenance(detail.record)) {
      return res.status(404).json({ error: 'National Memory record not found.' });
    }
    res.json(detail);
  } catch (error) {
    console.error('National Memory history failed:', error);
    res.status(500).json({ error: 'Failed to load National Memory record history.' });
  }
});

const createMemorySchema = z.object({
  title: z.string().min(5).max(240),
  summary: z.string().min(10).max(600),
  content: z.string().min(15).max(5000),
  domain: z.string().min(2).max(80),
  recordType: z.enum(['briefing', 'news', 'analysis', 'official_announcement', 'dataset', 'guide']),
  verificationStatus: z.enum(['PUBLISHED', 'PENDING', 'DISPUTED', 'UNVERIFIED']),
  evidenceClassification: z
    .enum(['official_announcement', 'reported_information', 'estimate', 'analysis', 'forecast', 'unverified_claim'])
    .optional(),
  implementationStatus: z
    .enum(['announced', 'enacted', 'under_implementation', 'completed', 'planned', 'disputed', 'not_applicable'])
    .optional(),
  region: z.string().min(2).max(100).optional().nullable(),
  geographicCoverage: z.string().min(2).max(160),
  issuingInstitution: z.string().max(160).optional(),
  sourceName: z.string().min(2).max(180),
  sourceUrl: z.string().url().refine(isSafeHttpUrl, 'Must be a valid public http/https URL'),
  publishedAt: z.string().refine(isCalendarDate, 'Must be a valid YYYY-MM-DD publication date'),
  eventDate: z.string().refine(isCalendarDate, 'Must be a valid YYYY-MM-DD event date').optional(),
});

app.post(
  '/api/admin/memory',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const parsed = createMemorySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid memory record payload.' });
    }
    try {
      const result = await createNationalMemoryRecord({
        ...parsed.data,
        actorEmail: req.dbUser?.email || 'editor',
      });
      await recordAudit(req.dbUser, 'CREATE_NATIONAL_MEMORY_RECORD', 'knowledge_record', String(result.record.id), {
        duplicateDetected: result.duplicateDetected,
        classification: result.record.evidenceClassification,
      });
      res.status(result.duplicateDetected ? 200 : 201).json(result);
    } catch (error) {
      console.error('Create National Memory record failed:', error);
      res.status(500).json({ error: 'Failed to store National Memory record.' });
    }
  }
);

const reviseMemorySchema = z.object({
  title: z.string().min(5).max(240).optional(),
  summary: z.string().min(10).max(600).optional(),
  content: z.string().min(15).max(5000).optional(),
  verificationStatus: z.enum(['VERIFIED', 'CORROBORATED', 'PUBLISHED', 'PENDING', 'DISPUTED', 'OUTDATED', 'UNVERIFIED']).optional(),
  evidenceClassification: z
    .enum(['verified_fact', 'official_announcement', 'reported_information', 'estimate', 'analysis', 'forecast', 'unverified_claim'])
    .optional(),
  implementationStatus: z
    .enum(['announced', 'enacted', 'under_implementation', 'completed', 'planned', 'disputed', 'not_applicable'])
    .optional(),
  eventDate: z.string().refine(isCalendarDate, 'Must be a valid YYYY-MM-DD event date').optional(),
  publishedAt: z.string().refine(isCalendarDate, 'Must be a valid YYYY-MM-DD publication date').optional(),
  sourceUrl: z.string().url().refine(isSafeHttpUrl, 'Must be a valid public http/https URL').optional(),
  sourcePublisher: z.string().min(2).max(180).optional(),
  geographicCoverage: z.string().min(2).max(160).optional(),
  changeType: z.enum(['editorial_correction', 'status_update', 'source_corroboration', 'retraction']),
  changeReason: z.string().min(5).max(500),
});

app.patch(
  '/api/admin/memory/:id/revise',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid memory record ID.' });
    }
    const parsed = reviseMemorySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid revision payload.' });
    }
    try {
      const result = await reviseNationalMemoryRecord(id, parsed.data, req.dbUser?.email || 'editor');
      await recordAudit(req.dbUser, 'REVISE_NATIONAL_MEMORY_RECORD', 'knowledge_record', String(id), {
        versionNumber: result.version.versionNumber,
        changeType: parsed.data.changeType,
      });
      res.json(result);
    } catch (error) {
      console.error('Revise National Memory record failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to revise National Memory record.' });
    }
  }
);

app.get('/api/coverage/national', async (_req, res) => {
  try {
    await ensureInitialSeed();
    const coverage = await getNationalCoverageIntelligence();
    res.json(coverage);
  } catch (error) {
    console.error('National coverage intelligence failed:', error);
    res.status(500).json({ error: 'Failed to compute National Knowledge Coverage.' });
  }
});

app.get('/api/cities', async (_req, res) => {
  try {
    await ensureInitialSeed();
    const data = await getCitiesDirectory();
    res.json(data);
  } catch (error) {
    console.error('Cities directory failed:', error);
    res.status(500).json({ error: 'Failed to load City Intelligence directory.' });
  }
});

app.get('/api/cities/:slug', async (req, res) => {
  try {
    await ensureInitialSeed();
    const dossier = await getCityDossierBySlug(req.params.slug);
    if (!dossier) {
      return res.status(404).json({ error: 'City intelligence dossier not found.' });
    }
    res.json(dossier);
  } catch (error) {
    console.error('City dossier failed:', error);
    res.status(500).json({ error: 'Failed to load city transformation dossier.' });
  }
});

app.get('/api/assets', async (req, res) => {
  try {
    await ensureInitialSeed();
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : undefined;
    const region = typeof req.query.region === 'string' ? req.query.region.trim() : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
    const data = await getNationalAssets({ category, status, region, q });
    res.json(data);
  } catch (error) {
    console.error('National assets query failed:', error);
    res.status(500).json({ error: 'Failed to load National Asset Intelligence.' });
  }
});

app.get('/api/benchmarks', async (req, res) => {
  try {
    await ensureInitialSeed();
    const topic = typeof req.query.topic === 'string' ? req.query.topic.trim() : undefined;
    const indicatorCode = typeof req.query.indicatorCode === 'string' ? req.query.indicatorCode.trim() : undefined;
    const countriesParam = typeof req.query.countries === 'string' ? req.query.countries.trim() : '';
    const countries = countriesParam
      ? countriesParam.split(',').map((c) => c.trim().toUpperCase()).filter(Boolean)
      : undefined;
    const data = await compareEthiopiaBenchmarks({ topic, indicatorCode, countries });
    res.json(data);
  } catch (error) {
    console.error('Benchmarks query failed:', error);
    res.status(500).json({ error: 'Failed to load international benchmarking comparisons.' });
  }
});

app.post(
  '/api/admin/benchmarks/sync',
  requireAuth,
  requireRole(['admin', 'editor']),
  async (req: AuthRequest, res) => {
    try {
      const topic = typeof req.body?.topic === 'string' ? req.body.topic : undefined;
      const result = await syncBenchmarksFromWorldBank(topic);
      await recordAudit(req.dbUser, 'SYNC_INTERNATIONAL_BENCHMARKS', 'benchmark_indicators', topic || 'all', result);
      res.json(result);
    } catch (error) {
      console.error('Benchmark sync failed:', error);
      res.status(500).json({ error: 'Failed to sync World Bank benchmark indicators.' });
    }
  }
);

// --- Phase 3D Addendum: National Development Observatory, Opportunity Graph, Jobs/Skills, Public Services & Climate ---

app.get('/api/observatory', async (req, res) => {
  try {
    await ensureInitialSeed();
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : undefined;
    const sector = typeof req.query.sector === 'string' ? req.query.sector.trim() : undefined;
    const region = typeof req.query.region === 'string' ? req.query.region.trim() : undefined;
    const data = await getDevelopmentObservatory({ status, sector, region });
    res.json(data);
  } catch (error) {
    console.error('Development observatory query failed:', error);
    res.status(500).json({ error: 'Failed to load National Development Observatory.' });
  }
});

app.get('/api/observatory/:id/history', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid project ID.' });
  }
  try {
    await ensureInitialSeed();
    const detail = await getProjectObservatoryHistory(id);
    if (!detail) {
      return res.status(404).json({ error: 'Observatory project not found.' });
    }
    res.json(detail);
  } catch (error) {
    console.error('Observatory project history failed:', error);
    res.status(500).json({ error: 'Failed to load observatory project change history.' });
  }
});

app.get('/api/opportunity-graph', async (_req, res) => {
  try {
    await ensureInitialSeed();
    const graph = await getEthiopiaOpportunityGraph();
    res.json(graph);
  } catch (error) {
    console.error('Opportunity Graph failed:', error);
    res.status(500).json({ error: 'Failed to load Ethiopia Opportunity Graph.' });
  }
});

app.get('/api/jobs-skills', async (req, res) => {
  try {
    await ensureInitialSeed();
    const sector = typeof req.query.sector === 'string' ? req.query.sector.trim() : undefined;
    const region = typeof req.query.region === 'string' ? req.query.region.trim() : undefined;
    const recordKind = typeof req.query.recordKind === 'string' ? req.query.recordKind.trim() : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
    const data = await getJobsSkillsIntelligence({ sector, region, recordKind, q });
    res.json(data);
  } catch (error) {
    console.error('Jobs & Skills intelligence failed:', error);
    res.status(500).json({ error: 'Failed to load Jobs & Skills Intelligence.' });
  }
});

app.get('/api/public-services', async (req, res) => {
  try {
    await ensureInitialSeed();
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;
    const institution = typeof req.query.institution === 'string' ? req.query.institution.trim() : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
    const data = await getPublicServices({ category, institution, q });
    res.json(data);
  } catch (error) {
    console.error('Public services discovery failed:', error);
    res.status(500).json({ error: 'Failed to load Public Service Discovery directory.' });
  }
});

app.get('/api/climate-resilience', async (req, res) => {
  try {
    await ensureInitialSeed();
    const hazardOrDomain =
      typeof req.query.hazardOrDomain === 'string' ? req.query.hazardOrDomain.trim() : undefined;
    const region = typeof req.query.region === 'string' ? req.query.region.trim() : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
    const data = await getClimateResilienceIntel({ hazardOrDomain, region, q });
    res.json(data);
  } catch (error) {
    console.error('Climate & resilience intelligence failed:', error);
    res.status(500).json({ error: 'Failed to load Climate & Resilience Intelligence.' });
  }
});

// Keep unknown API routes machine-readable instead of returning the SPA HTML document.
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

async function startServer() {
  const PORT = Number(process.env.PORT || 3000);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', async () => {
    console.log(`KAKU Ethiopia server running on http://0.0.0.0:${PORT}`);
    try {
      await ensureInitialSeed();
      console.log('KAKU national source registry initialized.');
    } catch (error) {
      console.error('KAKU source registry initialization deferred:', error);
    }
    startAutonomousScheduler();
  });
}

startServer();
