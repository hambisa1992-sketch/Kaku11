import { and, desc, eq, ilike, inArray, ne, or } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  benchmarkIndicators,
  cityProfiles,
  cityTransformationMilestones,
  climateResilienceIntel,
  domainProfiles,
  economicIndicators,
  entities,
  ethiopiaRegions,
  jobsSkillsIntelligence,
  knowledgeRecords,
  marketIntelligencePrices,
  nationalAssets,
  nationalProjects,
  publicServices,
} from '../db/schema.ts';
import { hasPublicFactualProvenance, scoreIndicatorQueryMatch, sourcePublicationDateLabel } from '../lib/evidencePolicy.ts';
import { sanitizeUntrustedText } from '../lib/security.ts';
import { RetrievedEvidence } from './aiProvider.ts';
import { findGraphContextForQuery } from './knowledgeGraph.ts';

const STOPWORDS = new Set([
  'the', 'and', 'for', 'are', 'was', 'were', 'with', 'from', 'that', 'this', 'what', 'which',
  'when', 'where', 'who', 'whom', 'why', 'how', 'about', 'into', 'over', 'after', 'before',
  'between', 'under', 'above', 'such', 'than', 'then', 'there', 'their', 'they', 'them',
  'have', 'has', 'had', 'can', 'could', 'will', 'would', 'should', 'does', 'did', 'not',
  'main', 'major', 'current', 'explain', 'find', 'information', 'tell', 'give', 'show',
  'status', 'exact', 'reporting', 'period', 'periods', 'ethiopia', 'ethiopian', 'recent',
  'developments', 'compare', 'against', 'of', 'in', 'on', 'to', 'at', 'by', 'as', 'is', 'an',
]);

const MULTILINGUAL_EXPANSIONS: Array<[RegExp, string[]]> = [
  [/ወጪ|ንግድ|daldala|alergii/i, ['export', 'trade', 'coffee', 'commodity']],
  [/ቡና|buna/i, ['coffee', 'arabica', 'export', 'oromia', 'sidama']],
  [/ኢኮኖሚ|ምጣኔ|dinagdee|guddina/i, ['economy', 'gdp', 'growth', 'inflation', 'macro']],
  [/ኢንቨስትመንት|invastimantii/i, ['investment', 'eic', 'industrial', 'sector']],
  [/ህዳሴ|ግድብ|hidha/i, ['gerd', 'renaissance', 'dam', 'hydroelectric']],
  [/ቱሪዝም|ቅርስ|tuurizimii/i, ['tourism', 'unesco', 'heritage', 'lalibela', 'bale', 'sof omar']],
  [/finfinne|አዲስ\s*አበባ|addis\s*abeba/i, ['addis ababa', 'addis', 'capital']],
  [/awassa|ሀዋሳ/i, ['hawassa', 'sidama', 'industrial']],
  [/ቋንቋ|afaan|oromoo|ግዕዝ|ፊደል/i, ['language', 'geez', 'fidel', 'qubee', 'amharic', 'oromo']],
  [/ጤና|fayyaa|ሆስፒታል/i, ['health', 'ephi', 'hospital', 'healthcare', 'wash']],
  [/ትምህርት|barnoota|ዩኒቨርሲቲ/i, ['education', 'university', 'tvet', 'research']],
  [/ግብርና|qonna/i, ['agriculture', 'wheat', 'coffee', 'teff', 'sesame', 'livestock']],
];

export function tokenizeQuery(text: string): string[] {
  const rawTokens = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));

  const expanded = new Set<string>(rawTokens);
  for (const [pattern, extras] of MULTILINGUAL_EXPANSIONS) {
    if (pattern.test(text)) {
      for (const word of extras) expanded.add(word);
    }
  }
  return Array.from(expanded);
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

export interface GraphRetrievalOutput {
  evidence: RetrievedEvidence[];
  matchedEntities: Array<{ name: string; slug: string; entityType: string; primaryDomain: string }>;
  graphRelationships: Array<{
    fromName: string;
    fromDomain: string;
    relationType: string;
    toName: string;
    toDomain: string;
    evidenceSummary: string;
  }>;
  evidenceClassificationCounts: Record<string, number>;
  coverageGaps: string[];
}

// A failure in one optional intelligence table must not abort all research retrieval.
async function safeRetrievalQuery<T extends unknown[]>(label: string, query: PromiseLike<T>): Promise<T> {
  try {
    return await query;
  } catch (error) {
    console.error(`[AI retrieval] Optional source query failed: ${label}`, error);
    return [] as unknown as T;
  }
}

export async function retrieveCrossDomainEvidence(
  query: string,
  queryEmbedding: number[] | null = null,
  limit = 8,
  includeResearchLeads = false
): Promise<GraphRetrievalOutput> {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0 && !queryEmbedding) {
    return {
      evidence: [],
      matchedEntities: [],
      graphRelationships: [],
      evidenceClassificationCounts: {},
      coverageGaps: [],
    };
  }

  const emptyGraphContext: Awaited<ReturnType<typeof findGraphContextForQuery>> = {
    matchedEntities: [],
    connectedEntityIds: [],
    relationships: [],
    linkedRecordIds: [],
    linkedProjectIds: [],
    linkedIndicatorIds: [],
  };
  const graphCtx = await findGraphContextForQuery(query).catch((error) => {
    console.error('[AI retrieval] Knowledge graph lookup failed; continuing with direct evidence sources.', error);
    return emptyGraphContext;
  });
  const recordSearchConditions = tokens.slice(0, 24).flatMap((token) => {
    const pattern = `%${token}%`;
    return [
      ilike(knowledgeRecords.title, pattern),
      ilike(knowledgeRecords.summary, pattern),
      ilike(knowledgeRecords.content, pattern),
      ilike(knowledgeRecords.region, pattern),
    ];
  });
  if (graphCtx.linkedRecordIds.length > 0) {
    recordSearchConditions.push(inArray(knowledgeRecords.id, graphCtx.linkedRecordIds));
  }
  const recordFilter = and(
    eq(knowledgeRecords.reviewStatus, 'published'),
    ne(knowledgeRecords.dataOrigin, 'seed_reference'),
    recordSearchConditions.length > 0 ? or(...recordSearchConditions) : undefined
  );

  const [
    records,
    projects,
    indicators,
    profiles,
    regions,
    cities,
    cityMilestones,
    locationEntities,
    assets,
    benchmarks,
    jobsSkills,
    services,
    climateRows,
    marketRows,
  ] = await Promise.all([
    safeRetrievalQuery('knowledge_records', db
      .select()
      .from(knowledgeRecords)
      .where(recordFilter)
      .orderBy(desc(knowledgeRecords.collectedAt))
      .limit(tokens.length > 0 ? 500 : 200)),
    safeRetrievalQuery('national_projects', db.select().from(nationalProjects).where(and(ne(nationalProjects.dataOrigin, 'seed_reference'), eq(nationalProjects.verificationStatus, 'VERIFIED'))).limit(50)),
    safeRetrievalQuery('economic_indicators', db.select().from(economicIndicators).where(ne(economicIndicators.dataOrigin, 'seed_reference')).limit(40)),
    safeRetrievalQuery('domain_profiles', db.select().from(domainProfiles).where(and(eq(domainProfiles.verificationStatus, 'VERIFIED'), ne(domainProfiles.dataOrigin, 'seed_reference'))).limit(150)),
    safeRetrievalQuery('ethiopia_regions', db.select().from(ethiopiaRegions).where(eq(ethiopiaRegions.verificationStatus, 'VERIFIED')).limit(20)),
    safeRetrievalQuery('city_profiles', db.select().from(cityProfiles).where(eq(cityProfiles.verificationStatus, 'VERIFIED')).limit(30)),
    safeRetrievalQuery('city_transformation_milestones', db.select().from(cityTransformationMilestones).where(eq(cityTransformationMilestones.verificationStatus, 'VERIFIED')).limit(60)),
    safeRetrievalQuery('entities', db.select().from(entities).where(and(eq(entities.entityType, 'location'), eq(entities.verificationStatus, 'VERIFIED'), ne(entities.dataOrigin, 'seed_reference'))).limit(40)),
    safeRetrievalQuery('national_assets', db.select().from(nationalAssets).where(eq(nationalAssets.verificationStatus, 'VERIFIED')).limit(60)),
    safeRetrievalQuery('benchmark_indicators', db.select().from(benchmarkIndicators).where(inArray(benchmarkIndicators.verificationStatus, ['VERIFIED', 'PUBLISHED'])).limit(100)),
    safeRetrievalQuery('jobs_skills_intelligence', db.select().from(jobsSkillsIntelligence).where(eq(jobsSkillsIntelligence.verificationStatus, 'VERIFIED')).limit(40)),
    safeRetrievalQuery('public_services', db.select().from(publicServices).where(eq(publicServices.verificationStatus, 'VERIFIED')).limit(40)),
    safeRetrievalQuery('climate_resilience_intel', db.select().from(climateResilienceIntel).where(eq(climateResilienceIntel.verificationStatus, 'VERIFIED')).limit(40)),
    safeRetrievalQuery('market_intelligence_prices', db.select().from(marketIntelligencePrices).where(eq(marketIntelligencePrices.verificationStatus, 'VERIFIED')).limit(40)),
  ]);

  // Include matching live-collected UNVERIFIED records as research leads for the
  // AI workspace only. They remain excluded from public domain pages and factual APIs.
  const pendingCandidates = includeResearchLeads && tokens.length > 0
    ? await safeRetrievalQuery('unverified_research_candidates', db
        .select()
        .from(knowledgeRecords)
        .where(and(
          eq(knowledgeRecords.reviewStatus, 'pending_review'),
          eq(knowledgeRecords.verificationStatus, 'UNVERIFIED'),
          eq(knowledgeRecords.dataOrigin, 'live_collected'),
          or(...recordSearchConditions),
        ))
        .orderBy(desc(knowledgeRecords.collectedAt))
        .limit(100))
    : [];

  const graphRecordSet = new Set(graphCtx.linkedRecordIds);
  const graphProjectSet = new Set(graphCtx.linkedProjectIds);
  const graphIndicatorSet = new Set(graphCtx.linkedIndicatorIds);
  const graphEntityIdSet = new Set(
    graphCtx.matchedEntities
      .filter((e): e is NonNullable<typeof e> => Boolean(e))
      .map((e) => e.id)
  );

  const candidates: Array<{ score: number; domain: string; item: RetrievedEvidence }> = [];

  for (const r of records.filter(hasPublicFactualProvenance)) {
    const haystack = `${r.title} ${r.summary} ${r.content} ${r.domain} ${r.region || ''} ${
      r.entities?.topics?.join(' ') || ''
    } ${r.entities?.locations?.join(' ') || ''}`.toLowerCase();

    let lexicalScore = 0;
    let matchedTokens = 0;
    for (const token of tokens) {
      if (r.title.toLowerCase().includes(token)) {
        lexicalScore += 3;
        matchedTokens += 1;
      } else if (haystack.includes(token)) {
        lexicalScore += 1.2;
        matchedTokens += 1;
      }
    }

    const vectorScore =
      queryEmbedding && Array.isArray(r.embedding) && r.embedding.length === queryEmbedding.length
        ? Math.max(0, cosineSimilarity(queryEmbedding, r.embedding)) * 8
        : 0;

    const isGraphLinked = graphRecordSet.has(r.id);
    const graphBoost = isGraphLinked ? 3.2 : 0;

    // Require genuine topical or canonical graph overlap
    if (lexicalScore < 2 && vectorScore < 4.5 && !isGraphLinked) {
      continue;
    }

    const originBoost = r.dataOrigin === 'live_collected' ? 1.5 : r.isSeedData ? 0.3 : 0.8;
    const authorityBoost =
      r.verificationStatus === 'VERIFIED'
        ? 1.5
        : r.verificationStatus === 'CORROBORATED'
          ? 1.0
          : 0.2;

    const totalScore =
      lexicalScore + matchedTokens * 0.5 + vectorScore + authorityBoost + originBoost + graphBoost;

    candidates.push({
      score: totalScore,
      domain: r.domain,
      item: {
        id: r.id,
        title: r.title,
        summary: `${r.summary} ${r.content.slice(0, 320)}`,
        domain: r.domain,
        verificationStatus: r.verificationStatus,
        evidenceClassification: r.evidenceClassification || 'reported_information',
        sourceName: r.sourceName,
        sourceUrl: r.sourceUrl,
        publishedAt: sourcePublicationDateLabel(r.publishedAt),
        region: r.region,
      },
    });
  }

  // Unverified source captures are visible to AI research as leads, never as facts.
  for (const r of pendingCandidates) {
    const haystack = `${r.title} ${r.summary} ${r.content} ${r.domain} ${r.region || ''}`.toLowerCase();
    let lexicalScore = 0;
    let matchedTokens = 0;
    for (const token of tokens) {
      if (r.title.toLowerCase().includes(token)) {
        lexicalScore += 2.2;
        matchedTokens += 1;
      } else if (haystack.includes(token)) {
        lexicalScore += 0.9;
        matchedTokens += 1;
      }
    }
    if (lexicalScore < 1.2) continue;
    candidates.push({
      score: lexicalScore + matchedTokens * 0.35,
      domain: r.domain,
      item: {
        id: r.id,
        title: r.title,
        summary: sanitizeUntrustedText(r.summary || r.content, 650),
        domain: r.domain,
        verificationStatus: 'UNVERIFIED',
        evidenceClassification: r.evidenceClassification || 'unverified_claim',
        sourceName: r.sourceName || r.issuingInstitution || 'Publisher not recorded',
        sourceUrl: r.sourceUrl,
        publishedAt: sourcePublicationDateLabel(r.publishedAt),
        region: r.geographicCoverage || r.region || undefined,
      },
    });
  }

  for (const p of projects.filter((record) => hasPublicFactualProvenance({
    sourceUrl: record.supportingSources?.[0]?.url,
    sourceName: record.sourcePublisher || record.supportingSources?.[0]?.name,
    sourcePublishedAt: record.sourcePublishedAt || record.supportingSources?.[0]?.publishedDate,
    geographicScope: record.geographicScope,
    verificationStatus: record.verificationStatus,
    dataOrigin: record.dataOrigin,
  }))) {
    const haystack = `${p.name} ${p.description} ${p.sector} ${p.region} ${p.locationName} ${p.status}`.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (p.name.toLowerCase().includes(token)) score += 3.5;
      else if (haystack.includes(token)) score += 1.2;
    }
    const isGraphLinked = graphProjectSet.has(p.id);
    if (score >= 2.4 || isGraphLinked) {
      candidates.push({
        score: score + (isGraphLinked ? 2.8 : 1.5),
        domain: 'infrastructure',
        item: {
          id: 100000 + p.id,
          title: `${p.name} (Project Status: ${p.status})`,
          summary: `${p.description} ${p.completionSummary || 'Completion details not supplied.'} Expected benefits: ${p.expectedBenefits}`, 
          domain: 'infrastructure',
          verificationStatus: p.verificationStatus,
          evidenceClassification: p.verificationStatus === 'VERIFIED' ? 'verified_fact' : 'reported_information',
          sourceName: p.sourcePublisher || p.supportingSources?.[0]?.name || 'Unknown publisher',
          sourceUrl: p.supportingSources?.[0]?.url || null,
          publishedAt: sourcePublicationDateLabel(p.sourcePublishedAt || p.supportingSources?.[0]?.publishedDate),
          region: p.geographicScope || undefined,
        },
      });
    }
  }

  for (const ind of indicators.filter(hasPublicFactualProvenance)) {
    const haystack = `${ind.label} ${ind.value} ${ind.category} ${ind.notes || ''}`;
    const score = scoreIndicatorQueryMatch(tokens, ind.label, haystack);
    const isGraphLinked = graphIndicatorSet.has(ind.id);
    if (score >= 2.5 || isGraphLinked) {
      const isForecast = /forecast|projection|outlook/i.test(`${ind.unit} ${ind.reportingPeriod}`);
      candidates.push({
        score: score + (ind.dataOrigin === 'live_api' ? 2.5 : 1.0) + (isGraphLinked ? 2.5 : 0),
        domain: 'economy',
        item: {
          id: 200000 + ind.id,
          title: `${ind.label}: ${ind.value} (${ind.reportingPeriod})`,
          summary: `${ind.label} reported at ${ind.value} (${ind.unit}) for ${ind.reportingPeriod}. ${ind.notes || ''}`,
          domain: 'economy',
          verificationStatus: ind.verificationStatus,
          evidenceClassification: isForecast ? 'forecast' : ind.verificationStatus === 'VERIFIED' ? 'verified_fact' : 'estimate',
          sourceName: ind.sourceName,
          sourceUrl: ind.sourceUrl,
          publishedAt: sourcePublicationDateLabel(ind.sourcePublishedAt),
          referencePeriod: ind.reportingPeriod,
          region: ind.geographicScope || null,
        },
      });
    }
  }

  for (const prof of profiles.filter(hasPublicFactualProvenance)) {
    const detailsText = prof.details ? JSON.stringify(prof.details) : '';
    const altText = Array.isArray(prof.alternativeNames) ? prof.alternativeNames.join(' ') : '';
    const haystack = `${prof.title} ${altText} ${prof.domain} ${prof.category} ${prof.subcategory} ${prof.region} ${prof.zoneOrCity || ''} ${prof.summary} ${detailsText}`.toLowerCase();

    let lexicalScore = 0;
    let matchedTokens = 0;
    for (const token of tokens) {
      if (prof.title.toLowerCase().includes(token) || altText.toLowerCase().includes(token)) {
        lexicalScore += 3.2;
        matchedTokens += 1;
      } else if (haystack.includes(token)) {
        lexicalScore += 1.3;
        matchedTokens += 1;
      }
    }

    const isGraphLinked = prof.linkedEntityId ? graphEntityIdSet.has(prof.linkedEntityId) : false;
    if (lexicalScore < 2.4 && !isGraphLinked) continue;

    const detailNote = [
      prof.details?.historicalSignificance,
      prof.details?.culturalSignificance,
      prof.details?.transportAccess,
      prof.details?.regulatoryBasis,
      prof.details?.sectorScope,
      prof.details?.dataAvailabilityNote,
    ]
      .filter(Boolean)
      .join(' ')
      .slice(0, 280);

    candidates.push({
      score: lexicalScore + matchedTokens * 0.5 + (isGraphLinked ? 2.4 : 0.6),
      domain: prof.domain,
      item: {
        id: 300000 + prof.id,
        title: `${prof.title} (${prof.region})`,
        summary: `${prof.summary}${detailNote ? ` ${detailNote}` : ''}`,
        domain: prof.domain,
        verificationStatus: prof.verificationStatus,
        sourceName: prof.sourceName,
        sourceUrl: prof.sourceUrl,
        publishedAt: sourcePublicationDateLabel(prof.sourcePublishedAt),
        region: prof.geographicScope || undefined,
      },
    });
  }

  for (const reg of regions.filter(hasPublicFactualProvenance)) {
    const localText = reg.localNames ? Object.values(reg.localNames).join(' ') : '';
    const haystack = `${reg.name} ${localText} ${reg.capital} ${reg.majorZones.join(' ')} ${reg.majorTowns.join(' ')} ${reg.languagesSpoken.join(' ')} ${reg.communities.join(' ')} ${reg.geographySummary} ${reg.economyHighlights} ${reg.agricultureHighlights} ${reg.tourismHighlights} ${reg.educationHighlights}`.toLowerCase();

    let lexicalScore = 0;
    let matchedTokens = 0;
    for (const token of tokens) {
      if (reg.name.toLowerCase().includes(token) || reg.capital.toLowerCase().includes(token)) {
        lexicalScore += 3.2;
        matchedTokens += 1;
      } else if (haystack.includes(token)) {
        lexicalScore += 1.2;
        matchedTokens += 1;
      }
    }
    if (lexicalScore < 2.6) continue;

    candidates.push({
      score: lexicalScore + matchedTokens * 0.4 + 0.4,
      domain: 'discovery',
      item: {
        id: 400000 + reg.id,
        title: `${reg.name} — Capital: ${reg.capital} (${reg.status.replace('_', ' ')})`,
        summary: `${reg.geographySummary} Zones: ${reg.majorZones.slice(0, 6).join(', ')}. Languages: ${reg.languagesSpoken.join(', ')}. Coverage (${reg.coverageStatus}): ${reg.dataGapsNote}`,
        domain: 'discovery',
        verificationStatus: 'PUBLISHED',
        evidenceClassification: 'verified_fact',
        sourceName: reg.sourceName,
        sourceUrl: reg.sourceUrl,
        publishedAt: sourcePublicationDateLabel(reg.sourcePublishedAt),
        region: reg.geographicScope || reg.name || undefined,
      },
    });
  }

  // Phase 3D: City Intelligence & Transformation retrieval
  const locEntityMap = new Map(locationEntities.map((e) => [e.id, e]));
  const coverageGaps: string[] = [];

  for (const city of cities.filter(hasPublicFactualProvenance)) {
    const cityEnt = locEntityMap.get(city.entityId);
    if (!cityEnt) continue;
    const cityMs = cityMilestones.filter((m) => m.entityId === city.entityId && hasPublicFactualProvenance(m));
    const msText = cityMs.map((m) => `${m.title} ${m.historicalBaseline} ${m.currentState}`).join(' ');
    const haystack = `${cityEnt.name} ${city.regionName} ${city.economicBase} ${city.infrastructureProfile} ${city.tourismProfile} ${msText}`.toLowerCase();

    let lexicalScore = 0;
    let matchedTokens = 0;
    for (const token of tokens) {
      if (cityEnt.name.toLowerCase().includes(token)) {
        lexicalScore += 3.4;
        matchedTokens += 1;
      } else if (haystack.includes(token)) {
        lexicalScore += 1.2;
        matchedTokens += 1;
      }
    }
    const isGraphLinked = graphEntityIdSet.has(city.entityId);
    if (lexicalScore < 2.6 && !isGraphLinked) continue;

    if (city.missingDataNote && coverageGaps.length < 3) {
      coverageGaps.push(`${cityEnt.name}: ${city.missingDataNote}`);
    }

    const milestoneSummary = cityMs.length > 0
      ? ` Transformation tracked: ${cityMs.map((m) => `${m.title} (${m.baselineDate} vs ${m.currentDate}, ${m.changeStatus})`).join('; ')}.`
      : '';

    candidates.push({
      score: lexicalScore + matchedTokens * 0.4 + (isGraphLinked ? 2.2 : 0.8),
      domain: 'discovery',
      item: {
        id: 500000 + city.id,
        title: `${cityEnt.name} City Intelligence (${city.regionName})`,
        summary: `Economic base: ${city.economicBase} Infrastructure: ${city.infrastructureProfile}${milestoneSummary} Data gap: ${city.missingDataNote}`,
        domain: 'discovery',
        verificationStatus: 'CORROBORATED',
        evidenceClassification: 'analysis',
        sourceName: city.sourceName,
        sourceUrl: city.sourceUrl,
        publishedAt: sourcePublicationDateLabel(city.sourcePublishedAt),
        region: city.geographicScope || city.regionName || undefined,
      },
    });
  }

  // Phase 3D: National Asset Intelligence retrieval
  for (const asset of assets.filter(hasPublicFactualProvenance)) {
    const haystack = `${asset.name} ${asset.assetCategory} ${asset.operationalStatus} ${asset.region} ${asset.locationName} ${asset.responsibleInstitution} ${asset.summary}`.toLowerCase();
    let lexicalScore = 0;
    let matchedTokens = 0;
    for (const token of tokens) {
      if (asset.name.toLowerCase().includes(token)) {
        lexicalScore += 3.5;
        matchedTokens += 1;
      } else if (haystack.includes(token)) {
        lexicalScore += 1.2;
        matchedTokens += 1;
      }
    }
    const isGraphLinked = asset.linkedEntityId ? graphEntityIdSet.has(asset.linkedEntityId) : false;
    if (lexicalScore < 2.6 && !isGraphLinked) continue;

    if (asset.dataGapsNote && coverageGaps.length < 3) {
      coverageGaps.push(`${asset.name}: ${asset.dataGapsNote}`);
    }

    candidates.push({
      score: lexicalScore + matchedTokens * 0.4 + (isGraphLinked ? 2.0 : 0.7),
      domain: 'infrastructure',
      item: {
        id: 600000 + asset.id,
        title: `${asset.name} [${asset.operationalStatus.replace('_', ' ').toUpperCase()}]`,
        summary: `${asset.summary} Capacity/Scale: ${asset.capacityOrScale}. Responsible: ${asset.responsibleInstitution}. Gaps: ${asset.dataGapsNote}`,
        domain: 'infrastructure',
        verificationStatus: asset.verificationStatus,
        evidenceClassification:
          asset.operationalStatus === 'potential_opportunity' || asset.operationalStatus === 'proposed'
            ? 'analysis'
            : 'verified_fact',
        sourceName: asset.sourceName,
        sourceUrl: asset.sourceUrl,
        publishedAt: sourcePublicationDateLabel(asset.sourcePublishedAt),
        region: asset.geographicScope || asset.region || undefined,
      },
    });
  }

  // Phase 3D: International Benchmarking retrieval (triggered when comparing peer countries or topics)
  const isCompareQuery = /compar|benchmark|peer|cross.country|international/i.test(query);
  if (isCompareQuery) {
    const byInd = new Map<string, typeof benchmarks>();
    for (const b of benchmarks.filter(hasPublicFactualProvenance)) {
      if (!byInd.has(b.indicatorCode)) byInd.set(b.indicatorCode, []);
      byInd.get(b.indicatorCode)!.push(b);
    }

    for (const [code, rows] of byInd.entries()) {
      const first = rows[0];
      const haystack = `${first.topic} ${first.indicatorName} ${rows.map((r) => r.countryName).join(' ')}`.toLowerCase();
      let score = 0;
      for (const token of tokens) {
        if (haystack.includes(token)) score += 2.0;
      }
      if (score < 2.0) continue;

      const summaryParts = rows.map(
        (r) => `${r.countryName} (${r.referenceYear}): ${r.displayValue}${r.missingReason ? ` [${r.missingReason}]` : ''}`
      );
      candidates.push({
        score: score + 2.2,
        domain: 'economy',
        item: {
          id: 700000 + first.id,
          title: `International Benchmark (${code}): ${first.indicatorName}`,
          summary: `${summaryParts.join(' | ')}. Methodology: ${first.methodologyNote}`,
          domain: 'economy',
          verificationStatus: 'VERIFIED',
          evidenceClassification: 'verified_fact',
          sourceName: first.sourceName,
          sourceUrl: first.sourceUrl,
          publishedAt: sourcePublicationDateLabel(first.sourcePublishedAt),
          referencePeriod: String(first.referenceYear),
          region: 'International Comparison',
        },
      });
    }
  }

  // Phase 3D Addendum: Jobs & Skills Intelligence retrieval
  for (const job of jobsSkills.filter(hasPublicFactualProvenance)) {
    const skillsList = Array.isArray(job.skillsRequired) ? job.skillsRequired.join(' ') : '';
    const haystack = `${job.title} ${job.sector} ${job.region} ${job.trainingProvider} ${job.summary} ${skillsList}`.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (job.title.toLowerCase().includes(token)) score += 3.2;
      else if (haystack.includes(token)) score += 1.2;
    }
    const isGraphLinked = job.linkedEntityId ? graphEntityIdSet.has(job.linkedEntityId) : false;
    if (score < 2.6 && !isGraphLinked) continue;

    if (job.missingVacancyDataNote && coverageGaps.length < 4) {
      coverageGaps.push(`${job.sector}: ${job.missingVacancyDataNote}`);
    }

    candidates.push({
      score: score + (isGraphLinked ? 1.8 : 0.6),
      domain: 'education',
      item: {
        id: 800000 + job.id,
        title: `${job.title} (${job.sector})`,
        summary: `${job.summary} Training: ${job.trainingProvider} (${job.credentialLevel}). Regional note: ${job.regionalEmploymentNote}. Gap: ${job.missingVacancyDataNote}`,
        domain: 'education',
        verificationStatus: job.verificationStatus,
        evidenceClassification: 'reported_information',
        sourceName: job.sourceName,
        sourceUrl: job.sourceUrl,
        publishedAt: sourcePublicationDateLabel(job.sourcePublishedAt),
        region: job.geographicScope || job.region || undefined,
      },
    });
  }

  // Phase 3D Addendum: Public Service Discovery retrieval (explicitly non-MESOB guide)
  for (const svc of services.filter(hasPublicFactualProvenance)) {
    const docsText = Array.isArray(svc.requiredDocuments) ? svc.requiredDocuments.join(' ') : '';
    const stepsText = Array.isArray(svc.processSteps) ? svc.processSteps.join(' ') : '';
    const haystack = `${svc.name} ${svc.category} ${svc.responsibleInstitution} ${svc.eligibility} ${docsText} ${stepsText}`.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (svc.name.toLowerCase().includes(token) || svc.responsibleInstitution.toLowerCase().includes(token)) score += 3.4;
      else if (haystack.includes(token)) score += 1.2;
    }
    if (score < 2.6) continue;

    candidates.push({
      score: score + 0.8,
      domain: 'government',
      item: {
        id: 850000 + svc.id,
        title: `Public Service Guide: ${svc.name} (${svc.responsibleInstitution})`,
        summary: `Official channel: ${svc.officialChannel}. Eligibility: ${svc.eligibility} Availability: ${svc.geographicAvailability}. ${svc.mesobDisclaimer}`,
        domain: 'government',
        verificationStatus: svc.verificationStatus,
        evidenceClassification: 'official_announcement',
        sourceName: svc.sourceName,
        sourceUrl: svc.sourceUrl,
        publishedAt: sourcePublicationDateLabel(svc.sourcePublishedAt),
        region: svc.geographicScope || undefined,
      },
    });
  }

  // Phase 3D Addendum: Climate & Resilience Intelligence retrieval (non-emergency disclaimer)
  for (const cl of climateRows.filter(hasPublicFactualProvenance)) {
    const haystack = `${cl.title} ${cl.hazardOrDomain} ${cl.region} ${cl.summary} ${cl.agriculturalImpact} ${cl.resilienceProjectStatus}`.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (cl.title.toLowerCase().includes(token) || cl.hazardOrDomain.toLowerCase().includes(token)) score += 3.2;
      else if (haystack.includes(token)) score += 1.2;
    }
    const isGraphLinked = cl.linkedEntityId ? graphEntityIdSet.has(cl.linkedEntityId) : false;
    if (score < 2.6 && !isGraphLinked) continue;

    if (cl.missingDataNote && coverageGaps.length < 4) {
      coverageGaps.push(`${cl.title}: ${cl.missingDataNote}`);
    }

    candidates.push({
      score: score + (isGraphLinked ? 1.8 : 0.7),
      domain: 'agriculture',
      item: {
        id: 900000 + cl.id,
        title: `${cl.title} [${cl.hazardOrDomain.replace('_', ' ').toUpperCase()}]`,
        summary: `${cl.summary} Agricultural impact: ${cl.agriculturalImpact} Resilience: ${cl.resilienceProjectStatus} (${cl.emergencyDisclaimer})`,
        domain: 'agriculture',
        verificationStatus: cl.verificationStatus,
        evidenceClassification: cl.verificationStatus === 'CORROBORATED' ? 'verified_fact' : 'reported_information',
        sourceName: cl.sourceName,
        sourceUrl: cl.sourceUrl,
        publishedAt: sourcePublicationDateLabel(cl.sourcePublishedAt),
        referencePeriod: cl.observationPeriod,
        region: cl.geographicScope || cl.region || undefined,
      },
    });
  }

  // Phase 3D Addendum: Market & Cost-of-Living Intelligence retrieval
  for (const mp of marketRows.filter(hasPublicFactualProvenance)) {
    const haystack = `${mp.itemName} ${mp.category} ${mp.region} ${mp.evidenceNotes} ${mp.collectionMethod || ''} ${mp.regionalComparisonNote || ''}`.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (mp.itemName.toLowerCase().includes(token)) score += 3.2;
      else if (haystack.includes(token)) score += 1.2;
    }
    if (score < 2.6) continue;

    const scopeNotice = mp.isRepresentativeNationalAverage
      ? 'National macroeconomic reference.'
      : 'Single-market/corridor scope — NOT a representative national average.';

    candidates.push({
      score: score + 0.7,
      domain: 'business',
      item: {
        id: 950000 + mp.id,
        title: `Market Indicator: ${mp.itemName} (${mp.priceValue} ${mp.currency} / ${mp.unit})`,
        summary: `${mp.evidenceNotes} Scope: ${mp.priceScope || 'single_market'} (${mp.sampleSize || 'localized sample'}). ${scopeNotice}`,
        domain: 'business',
        verificationStatus: mp.sourceType === 'official_stats' ? 'VERIFIED' : 'PUBLISHED',
        evidenceClassification:
          mp.sourceType === 'official_stats'
            ? 'verified_fact'
            : mp.sourceType === 'forecast'
              ? 'forecast'
              : mp.sourceType === 'estimated'
                ? 'estimate'
                : 'reported_information',
        sourceName: mp.sourceName,
        sourceUrl: mp.sourceUrl,
        publishedAt: sourcePublicationDateLabel(mp.sourcePublishedAt),
        referencePeriod: mp.observedDate,
        region: mp.geographicScope || mp.region || undefined,
      },
    });
  }

  candidates.sort((a, b) => b.score - a.score);

  // Encourage cross-domain diversity when multiple domains have high relevance
  const selected: RetrievedEvidence[] = [];
  const seenIds = new Set<number>();
  const domainCounts = new Map<string, number>();

  for (const c of candidates) {
    if (selected.length >= limit) break;
    const countInDomain = domainCounts.get(c.domain) || 0;
    if (countInDomain >= 3 && candidates.some((other) => !seenIds.has(other.item.id) && (domainCounts.get(other.domain) || 0) === 0)) {
      continue;
    }
    selected.push(c.item);
    seenIds.add(c.item.id);
    domainCounts.set(c.domain, countInDomain + 1);
  }

  if (selected.length < limit) {
    for (const c of candidates) {
      if (selected.length >= limit) break;
      if (!seenIds.has(c.item.id)) {
        selected.push(c.item);
        seenIds.add(c.item.id);
      }
    }
  }

  const evidenceClassificationCounts: Record<string, number> = {};
  for (const item of selected) {
    const cls = item.evidenceClassification || 'reported_information';
    evidenceClassificationCounts[cls] = (evidenceClassificationCounts[cls] || 0) + 1;
  }

  return {
    evidence: selected,
    matchedEntities: graphCtx.matchedEntities
      .filter((e): e is NonNullable<typeof e> => Boolean(e))
      .map((e) => ({
        name: e.name,
        slug: e.slug,
        entityType: e.entityType,
        primaryDomain: e.primaryDomain,
      })),
    graphRelationships: graphCtx.relationships.slice(0, 10),
    evidenceClassificationCounts,
    coverageGaps,
  };
}

export async function retrieveEthiopianEvidence(
  query: string,
  queryEmbedding: number[] | null = null,
  limit = 6
): Promise<RetrievedEvidence[]> {
  const { evidence } = await retrieveCrossDomainEvidence(query, queryEmbedding, limit);
  return evidence;
}
