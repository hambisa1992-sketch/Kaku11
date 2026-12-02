import { and, desc, eq, ilike, inArray, ne, or } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  economicIndicators,
  entities,
  entityAliases,
  entityLinks,
  entitySourceEvidence,
  knowledgeRecords,
  nationalProjects,
} from '../db/schema.ts';
import { sanitizeUntrustedText, slugify } from '../lib/security.ts';
import { hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';

const TRANSLITERATION_EQUIVALENTS: Array<[RegExp, string]> = [];
const GENERIC_QUERY_TERMS = new Set([
  'ethiopia', 'ethiopian', 'national', 'federal', 'regional', 'region',
  'ministry', 'office', 'commission', 'authority', 'service', 'sector',
  'bank', 'park', 'port', 'project', 'research', 'university', 'center',
  'hub', 'group', 'policy', 'reform', 'program', 'proclamation',
  'export', 'exports', 'trade', 'city', 'town', 'country',
]);

async function getEvidenceBackedEntityIds(
  evidenceRows: Array<typeof entitySourceEvidence.$inferSelect>,
): Promise<Set<number>> {
  const recordIds = [...new Set(evidenceRows.map((row) => row.knowledgeRecordId).filter((id): id is number => id !== null))];
  const projectIds = [...new Set(evidenceRows.map((row) => row.nationalProjectId).filter((id): id is number => id !== null))];
  const indicatorIds = [...new Set(evidenceRows.map((row) => row.economicIndicatorId).filter((id): id is number => id !== null))];

  const [records, projects, indicators] = await Promise.all([
    recordIds.length ? db.select().from(knowledgeRecords).where(inArray(knowledgeRecords.id, recordIds)) : [],
    projectIds.length ? db.select().from(nationalProjects).where(inArray(nationalProjects.id, projectIds)) : [],
    indicatorIds.length ? db.select().from(economicIndicators).where(inArray(economicIndicators.id, indicatorIds)) : [],
  ]);

  const validRecordIds = new Set(records.filter(hasPublicFactualProvenance).map((record) => record.id));
  const validProjectIds = new Set(projects.filter((project) => hasPublicFactualProvenance({
    sourceUrl: project.supportingSources?.[0]?.url,
    sourceName: project.sourcePublisher || project.supportingSources?.[0]?.name,
    sourcePublishedAt: project.sourcePublishedAt || project.supportingSources?.[0]?.publishedDate,
    geographicScope: project.geographicScope,
    verificationStatus: project.verificationStatus,
    dataOrigin: project.dataOrigin,
  })).map((project) => project.id));
  const validIndicatorIds = new Set(indicators.filter(hasPublicFactualProvenance).map((indicator) => indicator.id));

  return new Set(evidenceRows.filter((row) =>
    (row.knowledgeRecordId !== null && validRecordIds.has(row.knowledgeRecordId)) ||
    (row.nationalProjectId !== null && validProjectIds.has(row.nationalProjectId)) ||
    (row.economicIndicatorId !== null && validIndicatorIds.has(row.economicIndicatorId))
  ).map((row) => row.entityId));
}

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
  const qTokens = normalizedQ.split(/\s+/).filter((token) => token.length >= 2);

  const [verifiedEntities, allAliases, allEvidenceRows] = await Promise.all([
    db.select().from(entities).where(and(
      eq(entities.verificationStatus, 'VERIFIED'),
      ne(entities.dataOrigin, 'seed_reference'),
    )),
    db.select().from(entityAliases),
    db.select().from(entitySourceEvidence),
  ]);
  const evidenceBackedIds = await getEvidenceBackedEntityIds(allEvidenceRows);
  const evidenceBackedEntities = verifiedEntities.filter((entity) => evidenceBackedIds.has(entity.id));
  const evidenceBackedEntityIdSet = new Set(evidenceBackedEntities.map((entity) => entity.id));
  const visibleAliases = allAliases.filter((alias) => evidenceBackedEntityIdSet.has(alias.entityId));
  const matchedEntityIds = new Set<number>();

  for (const alias of visibleAliases) {
    const aliasNorm = alias.normalizedAlias;
    if (!aliasNorm || GENERIC_QUERY_TERMS.has(aliasNorm)) continue;
    if (aliasNorm.length >= 3 && paddedQ.includes(` ${aliasNorm} `)) {
      matchedEntityIds.add(alias.entityId);
      continue;
    }
    if (qTokens.some((token) => {
      if (GENERIC_QUERY_TERMS.has(token)) return false;
      if (aliasNorm === token) return true;
      return token.length >= 5 && aliasNorm.split(/\s+/).includes(token);
    })) {
      matchedEntityIds.add(alias.entityId);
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
  const links = (await db.select().from(entityLinks).where(and(
    eq(entityLinks.verificationStatus, 'VERIFIED'),
    or(inArray(entityLinks.fromEntityId, seedIds), inArray(entityLinks.toEntityId, seedIds)),
  ))).filter((link) =>
    hasPublicFactualProvenance(link) &&
    evidenceBackedEntityIdSet.has(link.fromEntityId) &&
    evidenceBackedEntityIdSet.has(link.toEntityId)
  );

  const connectedSet = new Set<number>(seedIds);
  for (const link of links) {
    connectedSet.add(link.fromEntityId);
    connectedSet.add(link.toEntityId);
  }
  const connectedIds = Array.from(connectedSet);
  const [entityRows, evidenceRows] = await Promise.all([
    db.select().from(entities).where(and(
      eq(entities.verificationStatus, 'VERIFIED'),
      ne(entities.dataOrigin, 'seed_reference'),
      inArray(entities.id, connectedIds),
    )),
    db.select().from(entitySourceEvidence).where(inArray(entitySourceEvidence.entityId, connectedIds)),
  ]);
  const visibleEntityRows = entityRows.filter((entity) => evidenceBackedIds.has(entity.id));
  const visibleEntityMap = new Map(visibleEntityRows.map((entity) => [entity.id, entity]));

  const recordIds = [...new Set(evidenceRows.map((row) => row.knowledgeRecordId).filter((id): id is number => id !== null))];
  const projectIds = [...new Set(evidenceRows.map((row) => row.nationalProjectId).filter((id): id is number => id !== null))];
  const indicatorIds = [...new Set(evidenceRows.map((row) => row.economicIndicatorId).filter((id): id is number => id !== null))];
  const [records, projects, indicators] = await Promise.all([
    recordIds.length ? db.select().from(knowledgeRecords).where(inArray(knowledgeRecords.id, recordIds)) : [],
    projectIds.length ? db.select().from(nationalProjects).where(inArray(nationalProjects.id, projectIds)) : [],
    indicatorIds.length ? db.select().from(economicIndicators).where(inArray(economicIndicators.id, indicatorIds)) : [],
  ]);
  const validRecordIds = new Set(records.filter(hasPublicFactualProvenance).map((record) => record.id));
  const validProjectIds = new Set(projects.filter((project) => hasPublicFactualProvenance({
    sourceUrl: project.supportingSources?.[0]?.url,
    sourceName: project.sourcePublisher || project.supportingSources?.[0]?.name,
    sourcePublishedAt: project.sourcePublishedAt || project.supportingSources?.[0]?.publishedDate,
    geographicScope: project.geographicScope,
    verificationStatus: project.verificationStatus,
    dataOrigin: project.dataOrigin,
  })).map((project) => project.id));
  const validIndicatorIds = new Set(indicators.filter(hasPublicFactualProvenance).map((indicator) => indicator.id));
  const eligibleEvidenceRows = evidenceRows.filter((row) =>
    visibleEntityMap.has(row.entityId) &&
    ((row.knowledgeRecordId !== null && validRecordIds.has(row.knowledgeRecordId)) ||
      (row.nationalProjectId !== null && validProjectIds.has(row.nationalProjectId)) ||
      (row.economicIndicatorId !== null && validIndicatorIds.has(row.economicIndicatorId)))
  );

  return {
    matchedEntities: seedIds.map((id) => visibleEntityMap.get(id)).filter(Boolean),
    connectedEntityIds: visibleEntityRows.map((entity) => entity.id),
    relationships: links.map((link) => ({
      fromName: visibleEntityMap.get(link.fromEntityId)?.name || String(link.fromEntityId),
      fromDomain: visibleEntityMap.get(link.fromEntityId)?.primaryDomain || 'discovery',
      relationType: link.relationType,
      toName: visibleEntityMap.get(link.toEntityId)?.name || String(link.toEntityId),
      toDomain: visibleEntityMap.get(link.toEntityId)?.primaryDomain || 'discovery',
      evidenceSummary: link.evidenceSummary,
      sourceUrl: link.sourceUrl,
      sourcePublisher: link.sourcePublisher,
      sourcePublishedAt: link.sourcePublishedAt,
      geographicScope: link.geographicScope,
    })),
    linkedRecordIds: Array.from(new Set(eligibleEvidenceRows.map((row) => row.knowledgeRecordId).filter((id): id is number => id !== null))),
    linkedProjectIds: Array.from(new Set(eligibleEvidenceRows.map((row) => row.nationalProjectId).filter((id): id is number => id !== null))),
    linkedIndicatorIds: Array.from(new Set(eligibleEvidenceRows.map((row) => row.economicIndicatorId).filter((id): id is number => id !== null))),
  };
}

export async function getEntityDirectory(filters: {
  entityType?: string;
  domain?: string;
  q?: string;
}) {
  const conditions = [eq(entities.verificationStatus, 'VERIFIED'), ne(entities.dataOrigin, 'seed_reference')];
  if (filters.entityType && filters.entityType !== 'all') conditions.push(eq(entities.entityType, filters.entityType));
  if (filters.domain && filters.domain !== 'all') conditions.push(eq(entities.primaryDomain, filters.domain));

  const [entityRows, aliasRows, linkRows, evidenceRows] = await Promise.all([
    db.select().from(entities).where(and(...conditions)).orderBy(entities.name),
    db.select().from(entityAliases),
    db.select().from(entityLinks).where(eq(entityLinks.verificationStatus, 'VERIFIED')),
    db.select().from(entitySourceEvidence),
  ]);
  const evidenceBackedIds = await getEvidenceBackedEntityIds(evidenceRows);
  const visibleEntities = entityRows.filter((entity) => evidenceBackedIds.has(entity.id));
  const visibleAliases = aliasRows.filter((alias) => evidenceBackedIds.has(alias.entityId));
  const visibleLinks = linkRows.filter((link) =>
    hasPublicFactualProvenance(link) &&
    evidenceBackedIds.has(link.fromEntityId) &&
    evidenceBackedIds.has(link.toEntityId)
  );
  const visibleEvidence = evidenceRows.filter((row) => evidenceBackedIds.has(row.entityId));

  const rawQ = filters.q?.trim().toLowerCase() || '';
  const normQ = rawQ ? normalizeAlias(rawQ) : '';
  const filteredRows = rawQ
    ? visibleEntities.filter((entity) => {
        if (entity.name.toLowerCase().includes(rawQ) ||
            entity.summary.toLowerCase().includes(rawQ) ||
            (entity.region || '').toLowerCase().includes(rawQ)) return true;
        return visibleAliases.some((alias) =>
          alias.entityId === entity.id &&
          (alias.alias.toLowerCase().includes(rawQ) ||
            (normQ.length >= 2 && alias.normalizedAlias.includes(normQ)))
        );
      })
    : visibleEntities;

  return {
    entities: filteredRows.map((entity) => ({
      ...entity,
      aliases: visibleAliases.filter((alias) => alias.entityId === entity.id),
      connectionsCount: visibleLinks.filter((link) => link.fromEntityId === entity.id || link.toEntityId === entity.id).length,
      evidenceCount: visibleEvidence.filter((row) => row.entityId === entity.id).length,
    })),
    totalLinks: visibleLinks.length,
    totalAliases: visibleAliases.length,
    totalEvidenceLinks: visibleEvidence.length,
  };
}


export async function getEntityDetailBySlug(slug: string) {
  const [entity] = await db.select().from(entities).where(and(
    eq(entities.slug, slug),
    eq(entities.verificationStatus, 'VERIFIED'),
    ne(entities.dataOrigin, 'seed_reference'),
  )).limit(1);
  if (!entity) return null;

  const [aliases, links, evRows, allEvidenceRows] = await Promise.all([
    db.select().from(entityAliases).where(eq(entityAliases.entityId, entity.id)),
    db.select().from(entityLinks).where(and(
      eq(entityLinks.verificationStatus, 'VERIFIED'),
      or(eq(entityLinks.fromEntityId, entity.id), eq(entityLinks.toEntityId, entity.id)),
    )),
    db.select().from(entitySourceEvidence).where(eq(entitySourceEvidence.entityId, entity.id)),
    db.select().from(entitySourceEvidence),
  ]);
  const evidenceBackedIds = await getEvidenceBackedEntityIds(allEvidenceRows);
  if (!evidenceBackedIds.has(entity.id)) return null;

  const visibleLinks = links.filter(hasPublicFactualProvenance);
  const relatedEntityIds = Array.from(new Set(
    visibleLinks.flatMap((link) => [link.fromEntityId, link.toEntityId]).filter((id) => id !== entity.id),
  ));
  const relatedEntities = relatedEntityIds.length
    ? (await db.select().from(entities).where(and(
        eq(entities.verificationStatus, 'VERIFIED'),
        ne(entities.dataOrigin, 'seed_reference'),
        inArray(entities.id, relatedEntityIds),
      ))).filter((related) => evidenceBackedIds.has(related.id))
    : [];
  const relatedMap = new Map(relatedEntities.map((related) => [related.id, related]));

  const recordIds = evRows.map((row) => row.knowledgeRecordId).filter((id): id is number => id !== null);
  const projectIds = evRows.map((row) => row.nationalProjectId).filter((id): id is number => id !== null);
  const indicatorIds = evRows.map((row) => row.economicIndicatorId).filter((id): id is number => id !== null);
  const [records, projects, indicators] = await Promise.all([
    recordIds.length ? db.select().from(knowledgeRecords).where(and(
      inArray(knowledgeRecords.id, recordIds),
      eq(knowledgeRecords.reviewStatus, 'published'),
    )).orderBy(desc(knowledgeRecords.publishedAt)) : [],
    projectIds.length ? db.select().from(nationalProjects).where(inArray(nationalProjects.id, projectIds)) : [],
    indicatorIds.length ? db.select().from(economicIndicators).where(inArray(economicIndicators.id, indicatorIds)) : [],
  ]);

  return {
    entity,
    aliases,
    locations: [],
    connections: visibleLinks.map((link) => {
      const outgoing = link.fromEntityId === entity.id;
      const peer = relatedMap.get(outgoing ? link.toEntityId : link.fromEntityId);
      return {
        id: link.id,
        direction: outgoing ? 'outgoing' : 'incoming',
        relationType: link.relationType,
        evidenceSummary: link.evidenceSummary,
        sourceUrl: link.sourceUrl,
        sourcePublisher: link.sourcePublisher,
        sourcePublishedAt: link.sourcePublishedAt,
        geographicScope: link.geographicScope,
        verificationStatus: link.verificationStatus,
        peerEntity: peer ? {
          id: peer.id,
          slug: peer.slug,
          name: peer.name,
          entityType: peer.entityType,
          primaryDomain: peer.primaryDomain,
        } : null,
      };
    }),
    linkedRecords: records.filter(hasPublicFactualProvenance),
    linkedProjects: projects.filter((project) => hasPublicFactualProvenance({
      sourceUrl: project.supportingSources?.[0]?.url,
      sourceName: project.sourcePublisher || project.supportingSources?.[0]?.name,
      sourcePublishedAt: project.sourcePublishedAt || project.supportingSources?.[0]?.publishedDate,
      geographicScope: project.geographicScope,
      verificationStatus: project.verificationStatus,
      dataOrigin: project.dataOrigin,
    })),
    linkedIndicators: indicators.filter(hasPublicFactualProvenance),
  };
}


export async function getEthiopiaOpportunityGraph() {
  const [allEntities, allLinks, evidenceRows] = await Promise.all([
    db.select().from(entities).where(and(
      eq(entities.verificationStatus, 'VERIFIED'),
      ne(entities.dataOrigin, 'seed_reference'),
    )),
    db.select().from(entityLinks).where(eq(entityLinks.verificationStatus, 'VERIFIED')),
    db.select().from(entitySourceEvidence),
  ]);
  const evidenceBackedIds = await getEvidenceBackedEntityIds(evidenceRows);
  const entityMap = new Map(allEntities.filter((entity) => evidenceBackedIds.has(entity.id)).map((entity) => [entity.id, entity]));
  const graphTypes = new Set([
    'national_challenge', 'natural_asset', 'economic_sector', 'commodity_resource',
    'skill_labour_demand', 'project', 'infrastructure', 'investment_opportunity',
    'climate_resilience', 'government_institution',
  ]);
  const opportunityNodes = Array.from(entityMap.values()).filter((entity) => graphTypes.has(entity.entityType));
  const nodeIds = new Set(opportunityNodes.map((entity) => entity.id));
  const opportunityEdges = allLinks.filter((link) =>
    hasPublicFactualProvenance(link) && nodeIds.has(link.fromEntityId) && nodeIds.has(link.toEntityId)
  ).map((link) => ({
    id: link.id,
    fromId: link.fromEntityId,
    fromName: entityMap.get(link.fromEntityId)!.name,
    fromType: entityMap.get(link.fromEntityId)!.entityType,
    relationType: link.relationType,
    toId: link.toEntityId,
    toName: entityMap.get(link.toEntityId)!.name,
    toType: entityMap.get(link.toEntityId)!.entityType,
    evidenceSummary: link.evidenceSummary,
    sourceUrl: link.sourceUrl,
    sourcePublisher: link.sourcePublisher,
    sourcePublishedAt: link.sourcePublishedAt,
    geographicScope: link.geographicScope,
    verificationStatus: link.verificationStatus,
  }));

  return {
    summary: {
      totalNodes: opportunityNodes.length,
      totalEdges: opportunityEdges.length,
      challengesCount: opportunityNodes.filter((node) => node.entityType === 'national_challenge' || node.entityType === 'climate_resilience').length,
      assetsCount: opportunityNodes.filter((node) => node.entityType === 'natural_asset' || node.entityType === 'commodity_resource').length,
      skillsCount: opportunityNodes.filter((node) => node.entityType === 'skill_labour_demand').length,
      opportunitiesCount: opportunityNodes.filter((node) => node.entityType === 'investment_opportunity').length,
    },
    nodes: opportunityNodes,
    edges: opportunityEdges,
    epistemicSynthesis: {
      documentedFacts: [],
      evidenceBasedInferences: [],
      aiHypotheses: [],
      missingInformation: opportunityNodes.length === 0
        ? ['No source-reviewed, evidence-linked graph nodes are currently available.']
        : [],
    },
    governanceGuardrail: 'AI-generated opportunity hypotheses and commercial assumptions remain separate from published factual records and require human review before publication.',
  };
}
