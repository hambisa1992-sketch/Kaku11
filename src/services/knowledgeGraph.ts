import { and, desc, eq, ilike, inArray, ne, or } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  commercialListings,
  economicIndicators,
  entities,
  entityAliases,
  entityLinks,
  entityLocations,
  entitySourceEvidence,
  knowledgeRecords,
  nationalProjects,
  sources,
} from '../db/schema.ts';
import { sanitizeUntrustedText, slugify } from '../lib/security.ts';

const TRANSLITERATION_EQUIVALENTS: Array<[RegExp, string]> = [];
const GENERIC_QUERY_TERMS = new Set([
  'ethiopia', 'ethiopian', 'national', 'federal', 'regional', 'region',
  'ministry', 'office', 'commission', 'authority', 'service', 'sector',
  'bank', 'park', 'port', 'project', 'research', 'university', 'center',
  'hub', 'group', 'policy', 'reform', 'program', 'proclamation',
  'export', 'exports', 'trade', 'city', 'town', 'country',
]);

export function normalizeAlias(raw: string): string {
  let normalized = raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [pattern, replacement] of TRANSLITERATION_EQUIVALENTS) {
    normalized = normalized.replace(pattern, replacement);
  }
  return normalized.trim();
}

export async function resolveOrCreateEntity(input: {
  canonicalId?: string;
  name: string;
  entityType: string;
  primaryDomain: string;
  domains?: string[];
  summary: string;
  description?: string;
  region?: string | null;
  officialUrl?: string | null;
  verificationStatus?: string;
  dataOrigin?: string;
  aliases?: Array<{ alias: string; language?: string; aliasType?: string }>;
}): Promise<{ entity: typeof entities.$inferSelect; created: boolean }> {
  const cleanName = sanitizeUntrustedText(input.name, 160);
  const normName = normalizeAlias(cleanName);
  const candidateCanonicalId =
    input.canonicalId || `eth:${slugify(input.entityType)}:${slugify(normName || cleanName)}`;
  const candidateSlug = slugify(cleanName) || slugify(candidateCanonicalId);

  // 1. Check canonicalId or slug
  const existingDirect = await db
    .select()
    .from(entities)
    .where(or(eq(entities.canonicalId, candidateCanonicalId), eq(entities.slug, candidateSlug)))
    .limit(1);

  if (existingDirect.length > 0) {
    return { entity: existingDirect[0], created: false };
  }

  // 2. Check normalized alias table (prevents duplicates across spellings/languages/transliterations)
  const allCandidateNorms = new Set<string>([normName]);
  for (const a of input.aliases || []) {
    const na = normalizeAlias(a.alias);
    if (na) allCandidateNorms.add(na);
  }

  const normList = Array.from(allCandidateNorms).filter(Boolean);
  if (normList.length > 0) {
    const matchedAlias = await db
      .select()
      .from(entityAliases)
      .where(inArray(entityAliases.normalizedAlias, normList))
      .limit(1);

    if (matchedAlias.length > 0) {
      const [found] = await db
        .select()
        .from(entities)
        .where(eq(entities.id, matchedAlias[0].entityId))
        .limit(1);
      if (found) {
        return { entity: found, created: false };
      }
    }
  }

  // 3. Create canonical entity + deterministic aliases
  const [created] = await db
    .insert(entities)
    .values({
      canonicalId: candidateCanonicalId,
      slug: candidateSlug,
      name: cleanName,
      entityType: input.entityType,
      primaryDomain: input.primaryDomain,
      domains: input.domains && input.domains.length > 0 ? input.domains : [input.primaryDomain],
      summary: sanitizeUntrustedText(input.summary, 450),
      description: sanitizeUntrustedText(input.description || input.summary, 2000),
      country: 'Ethiopia',
      region: input.region || null,
      officialUrl: input.officialUrl || null,
      verificationStatus: input.verificationStatus || 'UNVERIFIED',
      dataOrigin: input.dataOrigin || 'source_discovered',
    })
    .onConflictDoNothing({ target: entities.canonicalId })
    .returning();

  const entity =
    created ||
    (
      await db
        .select()
        .from(entities)
        .where(eq(entities.canonicalId, candidateCanonicalId))
        .limit(1)
    )[0];

  const aliasesToInsert = [
    { alias: cleanName, language: 'en', aliasType: 'official' },
    ...(input.aliases || []),
  ];

  for (const a of aliasesToInsert) {
    const cleanAlias = sanitizeUntrustedText(a.alias, 160);
    const norm = normalizeAlias(cleanAlias);
    if (!cleanAlias || !norm) continue;
    await db
      .insert(entityAliases)
      .values({
        entityId: entity.id,
        alias: cleanAlias,
        normalizedAlias: norm,
        language: a.language || 'en',
        aliasType: a.aliasType || 'official',
      })
      .onConflictDoNothing({ target: entityAliases.normalizedAlias });
  }

  return { entity, created: Boolean(created) };
}

export async function linkRecordToEntities(record: {
  id: number;
  title: string;
  summary: string;
  domain: string;
  region?: string | null;
  sourceId?: number | null;
}): Promise<number> {
  const haystack = normalizeAlias(`${record.title} ${record.summary} ${record.region || ''}`);
  if (!haystack) return 0;

  const verifiedEntities = await db.select().from(entities)
    .where(eq(entities.verificationStatus, 'VERIFIED'));
  if (verifiedEntities.length === 0) return 0;

  const verifiedIds = new Set(verifiedEntities.map((entity) => entity.id));
  const aliases = await db.select().from(entityAliases);
  const matchedEntities = verifiedEntities.filter((entity) => {
    const names = [entity.name, ...aliases.filter((alias) => alias.entityId === entity.id).map((alias) => alias.alias)];
    return names.some((name) => {
      const normalized = normalizeAlias(name);
      return normalized.length >= 3 && haystack.includes(normalized);
    });
  });

  let linksCreated = 0;
  for (const entity of matchedEntities) {
    if (!verifiedIds.has(entity.id)) continue;
    const existing = await db.select({ id: entitySourceEvidence.id })
      .from(entitySourceEvidence)
      .where(and(
        eq(entitySourceEvidence.entityId, entity.id),
        eq(entitySourceEvidence.knowledgeRecordId, record.id),
      )).limit(1);

    if (existing.length === 0) {
      await db.insert(entitySourceEvidence).values({
        entityId: entity.id,
        knowledgeRecordId: record.id,
        sourceId: record.sourceId ?? null,
        roleInRecord: entity.primaryDomain === record.domain ? 'subject' : 'cross_domain_reference',
      });
      linksCreated += 1;
    }
  }

  return linksCreated;
}

export async function findGraphContextForQuery(query: string) {
  const normalizedQ = normalizeAlias(query);
  const paddedQ = ` ${normalizedQ} `;
  const qTokens = normalizedQ.split(/\s+/).filter((t) => t.length >= 2);

  const verifiedEntities = await db.select().from(entities).where(eq(entities.verificationStatus, 'VERIFIED'));
  const verifiedEntityIds = new Set(verifiedEntities.map((entity) => entity.id));
  const allAliases = (await db.select().from(entityAliases)).filter((alias) => verifiedEntityIds.has(alias.entityId));
  const matchedEntityIds = new Set<number>();

  for (const a of allAliases) {
    const aliasNorm = a.normalizedAlias;
    if (!aliasNorm || GENERIC_QUERY_TERMS.has(aliasNorm)) continue;

    // 1. Exact phrase boundary match on normalized query (handles multi-word entities, abbreviations, Amharic/Oromo)
    if (aliasNorm.length >= 3 && paddedQ.includes(` ${aliasNorm} `)) {
      matchedEntityIds.add(a.entityId);
      continue;
    }

    // 2. Exact token match or specific single-word alias prefix/contains (never generic words like "ethiopian")
    if (
      qTokens.some((tok) => {
        if (GENERIC_QUERY_TERMS.has(tok)) return false;
        if (aliasNorm === tok) return true;
        // Allow matching e.g. query token "yirgacheffe" -> alias "yirgacheffe & gedeo coffee highlands" or "lalibela"
        return tok.length >= 5 && aliasNorm.split(/\s+/).includes(tok);
      })
    ) {
      matchedEntityIds.add(a.entityId);
    }
  }

  if (matchedEntityIds.size === 0) {
    return {
      matchedEntities: [],
      connectedEntityIds: [],
      relationships: [],
      linkedRecordIds: [],
      linkedProjectIds: [],
      linkedIndicatorIds: [],
    };
  }

  const seedIds = Array.from(matchedEntityIds);
  const links = await db
    .select()
    .from(entityLinks)
    .where(and(eq(entityLinks.verificationStatus, 'VERIFIED'), or(inArray(entityLinks.fromEntityId, seedIds), inArray(entityLinks.toEntityId, seedIds))));

  const connectedSet = new Set<number>(seedIds);
  for (const l of links) {
    connectedSet.add(l.fromEntityId);
    connectedSet.add(l.toEntityId);
  }
  const connectedIds = Array.from(connectedSet);

  const [entityRows, evidenceRows] = await Promise.all([
    db.select().from(entities).where(and(eq(entities.verificationStatus, 'VERIFIED'), inArray(entities.id, connectedIds))),
    db.select().from(entitySourceEvidence).where(inArray(entitySourceEvidence.entityId, connectedIds)),
  ]);

  const entityMap = new Map(entityRows.map((e) => [e.id, e]));

  return {
    matchedEntities: seedIds.map((id) => entityMap.get(id)).filter(Boolean),
    connectedEntityIds: connectedIds,
    relationships: links.map((l) => ({
      fromName: entityMap.get(l.fromEntityId)?.name || String(l.fromEntityId),
      fromDomain: entityMap.get(l.fromEntityId)?.primaryDomain || 'discovery',
      relationType: l.relationType,
      toName: entityMap.get(l.toEntityId)?.name || String(l.toEntityId),
      toDomain: entityMap.get(l.toEntityId)?.primaryDomain || 'discovery',
      evidenceSummary: l.evidenceSummary,
      sourceUrl: l.sourceUrl,
    })),
    linkedRecordIds: Array.from(
      new Set(evidenceRows.map((r) => r.knowledgeRecordId).filter((id): id is number => id !== null))
    ),
    linkedProjectIds: Array.from(
      new Set(evidenceRows.map((r) => r.nationalProjectId).filter((id): id is number => id !== null))
    ),
    linkedIndicatorIds: Array.from(
      new Set(evidenceRows.map((r) => r.economicIndicatorId).filter((id): id is number => id !== null))
    ),
  };
}

export async function getEntityDirectory(filters: {
  entityType?: string;
  domain?: string;
  q?: string;
}) {
  const conditions = [eq(entities.verificationStatus, 'VERIFIED')];
  if (filters.entityType && filters.entityType !== 'all') {
    conditions.push(eq(entities.entityType, filters.entityType));
  }
  if (filters.domain && filters.domain !== 'all') {
    conditions.push(eq(entities.primaryDomain, filters.domain));
  }

  const [entityRows, aliasRows, linkRows, evidenceRows] = await Promise.all([
    conditions.length
      ? db.select().from(entities).where(and(eq(entities.verificationStatus, 'VERIFIED'), ...conditions)).orderBy(entities.name)
      : db.select().from(entities).where(eq(entities.verificationStatus, 'VERIFIED')).orderBy(entities.name),
    db.select().from(entityAliases),
    db.select().from(entityLinks).where(eq(entityLinks.verificationStatus, 'VERIFIED')),
    db.select().from(entitySourceEvidence),
  ]);

  const rawQ = filters.q?.trim().toLowerCase() || '';
  const normQ = rawQ ? normalizeAlias(rawQ) : '';
  const filteredRows = rawQ
    ? entityRows.filter((e) => {
        if (
          e.name.toLowerCase().includes(rawQ) ||
          e.summary.toLowerCase().includes(rawQ) ||
          (e.region || '').toLowerCase().includes(rawQ)
        ) {
          return true;
        }
        return aliasRows.some(
          (a) =>
            a.entityId === e.id &&
            (a.alias.toLowerCase().includes(rawQ) ||
              (normQ.length >= 2 && a.normalizedAlias.includes(normQ)))
        );
      })
    : entityRows;

  return {
    entities: filteredRows.map((e) => ({
      ...e,
      aliases: aliasRows.filter((a) => a.entityId === e.id),
      connectionsCount: linkRows.filter((l) => l.fromEntityId === e.id || l.toEntityId === e.id).length,
      evidenceCount: evidenceRows.filter((ev) => ev.entityId === e.id).length,
    })),
    totalLinks: linkRows.length,
    totalAliases: aliasRows.length,
    totalEvidenceLinks: evidenceRows.length,
  };
}

export async function getEntityDetailBySlug(slug: string) {
  const [entity] = await db.select().from(entities).where(and(eq(entities.slug, slug), eq(entities.verificationStatus, 'VERIFIED'))).limit(1);
  if (!entity) return null;

  const [aliases, locations, links, evRows] = await Promise.all([
    db.select().from(entityAliases).where(eq(entityAliases.entityId, entity.id)),
    db.select().from(entityLocations).where(eq(entityLocations.entityId, entity.id)),
    db
      .select()
      .from(entityLinks)
      .where(and(eq(entityLinks.verificationStatus, 'VERIFIED'), or(eq(entityLinks.fromEntityId, entity.id), eq(entityLinks.toEntityId, entity.id)))),
    db.select().from(entitySourceEvidence).where(eq(entitySourceEvidence.entityId, entity.id)),
  ]);

  const relatedEntityIds = Array.from(
    new Set(links.flatMap((l) => [l.fromEntityId, l.toEntityId]).filter((id) => id !== entity.id))
  );
  const relatedEntities = relatedEntityIds.length
    ? await db.select().from(entities).where(and(eq(entities.verificationStatus, 'VERIFIED'), inArray(entities.id, relatedEntityIds)))
    : [];
  const relMap = new Map(relatedEntities.map((r) => [r.id, r]));

  const recIds = evRows.map((e) => e.knowledgeRecordId).filter((id): id is number => id !== null);
  const projIds = evRows.map((e) => e.nationalProjectId).filter((id): id is number => id !== null);
  const indIds = evRows.map((e) => e.economicIndicatorId).filter((id): id is number => id !== null);

  const [records, projects, indicators] = await Promise.all([
    recIds.length
      ? db
          .select({
            id: knowledgeRecords.id,
            slug: knowledgeRecords.slug,
            title: knowledgeRecords.title,
            summary: knowledgeRecords.summary,
            domain: knowledgeRecords.domain,
            verificationStatus: knowledgeRecords.verificationStatus,
            dataOrigin: knowledgeRecords.dataOrigin,
            sourceName: knowledgeRecords.sourceName,
            sourceUrl: knowledgeRecords.sourceUrl,
            publishedAt: knowledgeRecords.publishedAt,
          })
          .from(knowledgeRecords)
          .where(and(inArray(knowledgeRecords.id, recIds), eq(knowledgeRecords.reviewStatus, 'published')))
          .orderBy(desc(knowledgeRecords.publishedAt))
      : [],
    projIds.length ? db.select().from(nationalProjects).where(inArray(nationalProjects.id, projIds)) : [],
    indIds.length ? db.select().from(economicIndicators).where(inArray(economicIndicators.id, indIds)) : [],
  ]);

  return {
    entity,
    aliases,
    locations,
    connections: links.map((l) => {
      const isOutgoing = l.fromEntityId === entity.id;
      const peer = relMap.get(isOutgoing ? l.toEntityId : l.fromEntityId);
      return {
        id: l.id,
        direction: isOutgoing ? 'outgoing' : 'incoming',
        relationType: l.relationType,
        evidenceSummary: l.evidenceSummary,
        sourceUrl: l.sourceUrl,
        verificationStatus: l.verificationStatus,
        peerEntity: peer
          ? {
              id: peer.id,
              slug: peer.slug,
              name: peer.name,
              entityType: peer.entityType,
              primaryDomain: peer.primaryDomain,
            }
          : null,
      };
    }),
    linkedRecords: records,
    linkedProjects: projects,
    linkedIndicators: indicators,
  };
}

export async function getEthiopiaOpportunityGraph() {

  const [allEntities, allLinks] = await Promise.all([
    db.select().from(entities).where(eq(entities.verificationStatus, 'VERIFIED')),
    db.select().from(entityLinks),
  ]);

  const entityMap = new Map(allEntities.map((e) => [e.id, e]));
  const graphTypes = new Set([
    'national_challenge',
    'natural_asset',
    'economic_sector',
    'commodity_resource',
    'skill_labour_demand',
    'project',
    'infrastructure',
    'investment_opportunity',
    'climate_resilience',
    'government_institution',
  ]);

  const opportunityNodes = allEntities.filter((e) => graphTypes.has(e.entityType));
  const nodeIds = new Set(opportunityNodes.map((e) => e.id));

  const opportunityEdges = allLinks
    .filter((l) => nodeIds.has(l.fromEntityId) && nodeIds.has(l.toEntityId))
    .map((l) => ({
      id: l.id,
      fromId: l.fromEntityId,
      fromName: entityMap.get(l.fromEntityId)?.name || String(l.fromEntityId),
      fromType: entityMap.get(l.fromEntityId)?.entityType || 'unknown',
      relationType: l.relationType,
      toId: l.toEntityId,
      toName: entityMap.get(l.toEntityId)?.name || String(l.toEntityId),
      toType: entityMap.get(l.toEntityId)?.entityType || 'unknown',
      evidenceSummary: l.evidenceSummary,
      verificationStatus: l.verificationStatus,
    }));

  return {
    summary: {
      totalNodes: opportunityNodes.length,
      totalEdges: opportunityEdges.length,
      challengesCount: opportunityNodes.filter((n) => n.entityType === 'national_challenge' || n.entityType === 'climate_resilience').length,
      assetsCount: opportunityNodes.filter((n) => n.entityType === 'natural_asset' || n.entityType === 'commodity_resource').length,
      skillsCount: opportunityNodes.filter((n) => n.entityType === 'skill_labour_demand').length,
      opportunitiesCount: opportunityNodes.filter((n) => n.entityType === 'investment_opportunity').length,
    },
    nodes: opportunityNodes,
    edges: opportunityEdges,
    epistemicSynthesis: {
      documentedFacts: [
        'Arabica coffee, oilseeds, and cut flowers anchor Ethiopia’s goods exports (World Bank / ECTA).',
        'Hawassa Industrial Park and Modjo Dry Port are operational infrastructure nodes along the Addis–Djibouti logistics spine.',
        'Ethiopia transitioned to a market-determined Birr exchange rate in July 2024 alongside a $3.4B IMF ECF.',
      ],
      evidenceBasedInferences: [
        'Pairing Rift Valley horticultural surpluses with solar refrigeration and Modjo–Hawassa expressway access addresses documented cold-chain post-harvest losses.',
        'EU EUDR traceability and SEZ transition create structured demand for certified coffee Q-graders and industrial QA/maintenance TVET talent.',
      ],
      aiHypotheses: [
        'Decentralized solar-powered cold storage leased to Sidama/Oromia cooperative unions could improve export-grade recovery — requires on-site bankability and tariff modeling before capital deployment.',
      ],
      missingInformation: [
        'Verified woreda-level cold-storage utilization rates, private cooperative credit terms, and live private-sector vacancy totals remain uncollected.',
      ],
    },
    governanceGuardrail:
      'AI-generated opportunity hypotheses and commercial assumptions remain separated from VERIFIED national records and cannot auto-promote without human editorial review and primary evidence.',
  };
}
