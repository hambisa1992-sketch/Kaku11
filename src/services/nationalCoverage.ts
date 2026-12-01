import { and, eq, ne } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  businessDirectory,
  cityProfiles,
  domainProfiles,
  entities,
  ethiopiaRegions,
  knowledgeRecords,
  nationalAssets,
  nationalProjects,
  entitySourceEvidence,
} from '../db/schema.ts';
import { DOMAIN_DEFINITIONS } from './domainIntelligence.ts';
import { isRegionMatch } from '../lib/regionMatching.ts';
import { hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';

export type CoverageConfidence = 'not_assessed';

const EXTENDED_SECTOR_LIST = [
  ...DOMAIN_DEFINITIONS.map((d) => ({ id: d.id, label: d.label })),
  { id: 'energy_generation', label: 'Energy & Power Grid' },
  { id: 'water_resources', label: 'Water & River Basins' },
  { id: 'digital_tech', label: 'Telecom & Digital Infrastructure' },
  { id: 'manufacturing', label: 'Industrial Parks & Manufacturing' },
  { id: 'trade_logistics', label: 'Logistics, Dry Ports & Customs' },
];

function computeConfidence(_totalEvidence: number, _verifiedCount: number, _disputedCount: number): CoverageConfidence {
  return 'not_assessed';
}

function isOlderThanDays(dateStr: string | null | undefined, days: number, now = new Date()): boolean {
  if (!dateStr) return true;
  const ms = Date.parse(dateStr);
  if (Number.isNaN(ms)) return true;
  return (now.getTime() - ms) / (1000 * 60 * 60 * 24) > days;
}

export async function getNationalCoverageIntelligence() {
  const [
    regions,
    records,
    profiles,
    allEntities,
    projects,
    assets,
    cities,
    businesses,
    entityEvidence,
  ] = await Promise.all([
    db.select().from(ethiopiaRegions).where(eq(ethiopiaRegions.verificationStatus, 'VERIFIED')),
    db.select().from(knowledgeRecords).where(and(eq(knowledgeRecords.reviewStatus, 'published'), ne(knowledgeRecords.dataOrigin, 'seed_reference'))),
    db.select().from(domainProfiles).where(and(eq(domainProfiles.verificationStatus, 'VERIFIED'), ne(domainProfiles.dataOrigin, 'seed_reference'))),
    db.select().from(entities).where(eq(entities.verificationStatus, 'VERIFIED')),
    db.select().from(nationalProjects).where(and(eq(nationalProjects.verificationStatus, 'VERIFIED'), ne(nationalProjects.dataOrigin, 'seed_reference'))),
    db.select().from(nationalAssets).where(and(eq(nationalAssets.verificationStatus, 'VERIFIED'), ne(nationalAssets.dataOrigin, 'seed_reference'))),
    db.select().from(cityProfiles).where(eq(cityProfiles.verificationStatus, 'VERIFIED')),
    db.select().from(businessDirectory).where(and(eq(businessDirectory.status, 'active'), eq(businessDirectory.verificationStatus, 'VERIFIED'))),
    db.select().from(entitySourceEvidence),
  ]);

  const reviewedRegions = regions.filter(hasPublicFactualProvenance);
  const reviewedRecords = records.filter(hasPublicFactualProvenance);
  const reviewedProfiles = profiles.filter(hasPublicFactualProvenance);
  const reviewedProjects = projects.filter((project) => hasPublicFactualProvenance({
    sourceUrl: project.supportingSources?.[0]?.url,
    sourceName: project.sourcePublisher || project.supportingSources?.[0]?.name,
    sourcePublishedAt: project.sourcePublishedAt || project.supportingSources?.[0]?.publishedDate,
    geographicScope: project.geographicScope,
    verificationStatus: project.verificationStatus,
    dataOrigin: project.dataOrigin,
  }));
  const reviewedAssets = assets.filter(hasPublicFactualProvenance);
  const reviewedCities = cities.filter(hasPublicFactualProvenance);
  const reviewedBusinesses = businesses.filter(hasPublicFactualProvenance);
  const reviewedEntityIds = new Set(entityEvidence.filter((link) =>
    (link.knowledgeRecordId !== null && reviewedRecords.some((record) => record.id === link.knowledgeRecordId)) ||
    (link.nationalProjectId !== null && reviewedProjects.some((project) => project.id === link.nationalProjectId))
  ).map((link) => link.entityId));
  const reviewedEntities = allEntities.filter((entity) => reviewedEntityIds.has(entity.id));

  const now = new Date();

  const regionCoverage = reviewedRegions.map((reg) => {
    const matchesRegion = (val: string | null | undefined) =>
      isRegionMatch(val, reg.slug, reg.name);

    const regRecords = reviewedRecords.filter((r) => matchesRegion(r.region));
    const regProfiles = reviewedProfiles.filter((p) => matchesRegion(p.region));
    const regProjects = reviewedProjects.filter((p) => matchesRegion(p.region));
    const regAssets = reviewedAssets.filter((a) => matchesRegion(a.region));
    const regCities = reviewedCities.filter((c) => matchesRegion(c.regionName));
    const regBusinesses = reviewedBusinesses.filter((b) => matchesRegion(b.region));

    const verifiedOrCorroboratedCount =
      regRecords.filter((r) => r.verificationStatus === 'VERIFIED' || r.verificationStatus === 'CORROBORATED').length +
      regProjects.filter((p) => p.verificationStatus === 'VERIFIED' || p.verificationStatus === 'CORROBORATED').length;
    const disputedCount = regRecords.filter((r) => r.verificationStatus === 'DISPUTED').length;
    const outdatedCount = regRecords.filter(
      (r) => r.verificationStatus === 'OUTDATED' || isOlderThanDays(r.publishedAt, 365, now)
    ).length;

    const allDates = [
      ...regRecords.map((r) => r.publishedAt),
      ...regProjects.map((p) => p.sourcePublishedAt || p.supportingSources?.[0]?.publishedDate),
      ...regAssets.map((a) => a.sourcePublishedAt),
      reg.sourcePublishedAt,
    ]
      .filter(Boolean)
      .sort()
      .reverse();

    const totalItems =
      regRecords.length + regProfiles.length + regProjects.length + regAssets.length + regCities.length + regBusinesses.length;

    const missingDataSignals: string[] = [];
    if (regRecords.length === 0) missingDataSignals.push('No live or published knowledge records mapped directly to this region.');
    if (regAssets.length === 0) missingDataSignals.push('No national assets registered for this region yet.');
    if (regCities.length === 0) missingDataSignals.push('No detailed city intelligence profile structured for regional capital/hubs.');
    if (regBusinesses.length < 2) missingDataSignals.push('Sparse verified marketplace business coverage.');
    if (disputedCount > 0) missingDataSignals.push(`${disputedCount} disputed claim(s) require source reconciliation.`);
    if (reg.dataGapsNote) missingDataSignals.push(reg.dataGapsNote);

    return {
      slug: reg.slug,
      name: reg.name,
      capital: reg.capital,
      status: reg.status,
      declaredCoverageStatus: reg.coverageStatus,
      computedConfidence: computeConfidence(totalItems, verifiedOrCorroboratedCount, disputedCount),
      counts: {
        knowledgeRecords: regRecords.length,
        domainProfiles: regProfiles.length,
        nationalProjects: regProjects.length,
        nationalAssets: regAssets.length,
        cityProfiles: regCities.length,
        businesses: regBusinesses.length,
        verifiedOrCorroborated: verifiedOrCorroboratedCount,
        disputed: disputedCount,
        outdatedOrOlderThan1Yr: outdatedCount,
      },
      lastUpdatedAt: allDates[0] || reg.lastVerifiedAt,
      missingDataSignals,
    };
  });

  const sectorCoverage = EXTENDED_SECTOR_LIST.map((sec) => {
    const matchDomain = (val: string | null | undefined) => {
      if (!val) return false;
      const lower = val.toLowerCase();
      if (sec.id === 'energy_generation') return ['energy', 'dam', 'energy_generation'].includes(lower);
      if (sec.id === 'water_resources') return ['water_basin', 'water_resources'].includes(lower);
      if (sec.id === 'digital_tech') return ['tech_telecom', 'digital_tech'].includes(lower);
      if (sec.id === 'manufacturing') return ['industrial_park', 'manufacturing'].includes(lower);
      if (sec.id === 'trade_logistics') return ['logistics_trade', 'railway', 'airport', 'trade_logistics'].includes(lower);
      return lower === sec.id;
    };

    const secRecords = reviewedRecords.filter((r) => matchDomain(r.domain));
    const secProfiles = reviewedProfiles.filter((p) => matchDomain(p.domain));
    const secEntities = reviewedEntities.filter((e) => matchDomain(e.primaryDomain) || e.domains.some((d) => matchDomain(d)));
    const secAssets = reviewedAssets.filter((a) => matchDomain(a.assetCategory));
    const secProjects = reviewedProjects.filter((p) => matchDomain(p.sector));

    const verifiedCount = secRecords.filter(
      (r) => r.verificationStatus === 'VERIFIED' || r.verificationStatus === 'CORROBORATED'
    ).length;
    const disputedCount = secRecords.filter((r) => r.verificationStatus === 'DISPUTED').length;
    const total = secRecords.length + secProfiles.length + secEntities.length + secAssets.length + secProjects.length;

    const latestDate =
      [...secRecords.map((r) => r.publishedAt), ...secAssets.map((a) => a.sourcePublishedAt), ...secProjects.map((p) => p.sourcePublishedAt || p.supportingSources?.[0]?.publishedDate)]
        .filter(Boolean)
        .sort()
        .reverse()[0] || null;

    const missingSignals: string[] = [];
    if (secRecords.length === 0) missingSignals.push('No published knowledge records directly tagged to this sector.');
    if (secAssets.length === 0 && ['energy_generation', 'water_resources', 'manufacturing', 'trade_logistics', 'agriculture'].includes(sec.id)) {
      missingSignals.push('Asset inventory incomplete for this sector.');
    }
    if (disputedCount > 0) missingSignals.push(`${disputedCount} conflicting/disputed record(s) present.`);

    return {
      sectorId: sec.id,
      label: sec.label,
      confidence: computeConfidence(total, verifiedCount, disputedCount),
      counts: {
        knowledgeRecords: secRecords.length,
        domainProfiles: secProfiles.length,
        entities: secEntities.length,
        nationalProjects: secProjects.length,
        nationalAssets: secAssets.length,
        verifiedOrCorroborated: verifiedCount,
        disputed: disputedCount,
      },
      lastUpdatedAt: latestDate,
      missingSignals,
    };
  });

  const federalInstitutions = reviewedEntities
    .filter((e) => e.entityType === 'government_institution')
    .map((inst) => {
      const linkedRecords = records.filter(
        (r) =>
          (r.issuingInstitution || '').toLowerCase().includes(inst.name.split('(')[0].trim().toLowerCase()) ||
          r.sourceName.toLowerCase().includes(inst.name.split('(')[0].trim().toLowerCase()) ||
          r.entities?.organizations?.some((o) => o.toLowerCase().includes(inst.name.split('(')[0].trim().toLowerCase()))
      );
      return {
        slug: inst.slug,
        name: inst.name,
        primaryDomain: inst.primaryDomain,
        verificationStatus: inst.verificationStatus,
        officialUrl: inst.officialUrl,
        linkedRecordsCount: linkedRecords.length,
        coverageConfidence: 'not_assessed',
      };
    });

  return {
    generatedAt: now.toISOString(),
    nonExistencePrinciple:
      'Missing or sparse data in KAKU indicates uncollected, unpublished, or unverified evidence—never non-existence in Ethiopia.',
    summary: {
      regionsTracked: regionCoverage.length,
      regionsNotAssessed: null,
      sectorsTracked: sectorCoverage.length,
      federalInstitutionsTracked: federalInstitutions.length,
      totalPublishedRecords: reviewedRecords.length,
      totalDisputedRecords: reviewedRecords.filter((r) => r.verificationStatus === 'DISPUTED').length,
      totalAssetsTracked: reviewedAssets.length,
      totalCitiesStructured: reviewedCities.length,
    },
    regionCoverage,
    sectorCoverage,
    federalInstitutions,
  };
}
