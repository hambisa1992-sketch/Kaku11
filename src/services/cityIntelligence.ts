import { and, desc, eq, ilike, ne } from 'drizzle-orm';
import { hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';
import { db } from '../db/index.ts';
import {
  businessDirectory,
  cityProfiles,
  cityTransformationMilestones,
  entities,
  entityAliases,
  knowledgeRecords,
  nationalAssets,
  nationalProjects,
} from '../db/schema.ts';

export async function getCitiesDirectory() {

  const [profiles, allEntities, allAliases, allMilestones] = await Promise.all([
    db.select().from(cityProfiles).where(eq(cityProfiles.verificationStatus, 'VERIFIED')),
    
    db.select().from(entities).where(and(eq(entities.verificationStatus, 'VERIFIED'), ne(entities.dataOrigin, 'seed_reference'))),
    db.select().from(entityAliases),
    db.select().from(cityTransformationMilestones).where(eq(cityTransformationMilestones.verificationStatus, 'VERIFIED')).orderBy(desc(cityTransformationMilestones.currentDate)),
  ]);

  const entityMap = new Map(allEntities.map((e) => [e.id, e]));

  const cities = profiles.filter(hasPublicFactualProvenance)
    .map((prof) => {
      const entity = entityMap.get(prof.entityId);
      if (!entity) return null;
      const aliases = allAliases.filter((a) => a.entityId === entity.id).map((a) => a.alias);
      const milestones = allMilestones.filter((m) => m.entityId === entity.id && hasPublicFactualProvenance(m));
      return {
        ...prof,
        canonicalId: entity.canonicalId,
        slug: entity.slug,
        name: entity.name,
        aliases,
        latitude: null,
        longitude: null,
        milestonesCount: milestones.length,
        milestones,
      };
    })
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .sort((a, b) => (b.populationCensus2007 || 0) - (a.populationCensus2007 || 0));

  return {
    totalCities: cities.length,
    withTransformationMilestones: cities.filter((c) => c.milestonesCount > 0).length,
    cities,
  };
}

export async function getCityDossierBySlug(slug: string) {

  const [entity] = await db
    .select()
    .from(entities)
    .where(and(eq(entities.slug, slug), eq(entities.verificationStatus, 'VERIFIED'), ne(entities.dataOrigin, 'seed_reference')))
    .limit(1);

  if (!entity) return null;

  const [profile] = await db
    .select()
    .from(cityProfiles)
    .where(eq(cityProfiles.entityId, entity.id))
    .limit(1);

  if (!profile || !hasPublicFactualProvenance(profile)) return null;

  const cityNamePattern = `%${entity.name}%`;

  const [aliases, locations, milestones, projects, assets, businesses, records] = await Promise.all([
    db.select().from(entityAliases).where(eq(entityAliases.entityId, entity.id)),
    Promise.resolve([]),
    db
      .select()
      .from(cityTransformationMilestones)
      .where(eq(cityTransformationMilestones.entityId, entity.id))
      .orderBy(desc(cityTransformationMilestones.currentDate)),
    db
      .select()
      .from(nationalProjects)
      .where(ilike(nationalProjects.locationName, cityNamePattern))
      .limit(10),
    db
      .select()
      .from(nationalAssets)
      .where(ilike(nationalAssets.locationName, cityNamePattern))
      .limit(15),
    db
      .select({
        id: businessDirectory.id,
        slug: businessDirectory.slug,
        name: businessDirectory.name,
        category: businessDirectory.category,
        cityTown: businessDirectory.cityTown,
        verificationTier: businessDirectory.verificationTier,
        sourceName: businessDirectory.sourceName,
        sourceUrl: businessDirectory.sourceUrl,
        sourcePublishedAt: businessDirectory.sourcePublishedAt,
        geographicScope: businessDirectory.geographicScope,
        verificationStatus: businessDirectory.verificationStatus,
        dataOrigin: businessDirectory.sourceName,
      })
      .from(businessDirectory)
      .where(ilike(businessDirectory.cityTown, cityNamePattern))
      .limit(12),
    db
      .select()
      .from(knowledgeRecords)
      .where(ilike(knowledgeRecords.title, cityNamePattern))
      .orderBy(desc(knowledgeRecords.publishedAt))
      .limit(10),
  ]);

  return {
    entity,
    profile,
    aliases,
    locations: [],
    milestones: milestones.filter(hasPublicFactualProvenance),
    linkedProjects: projects.filter((project) => hasPublicFactualProvenance({
      sourceUrl: project.supportingSources?.[0]?.url,
      sourceName: project.sourcePublisher || project.supportingSources?.[0]?.name,
      sourcePublishedAt: project.sourcePublishedAt || project.supportingSources?.[0]?.publishedDate,
      geographicScope: project.geographicScope,
      verificationStatus: project.verificationStatus,
      dataOrigin: project.dataOrigin,
    })),
    linkedAssets: assets.filter(hasPublicFactualProvenance),
    linkedBusinesses: businesses.filter(hasPublicFactualProvenance),
    linkedRecords: records.filter(hasPublicFactualProvenance),
  };
}
