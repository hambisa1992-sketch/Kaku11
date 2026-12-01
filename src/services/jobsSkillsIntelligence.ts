import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { jobsSkillsIntelligence } from '../db/schema.ts';
import { hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';

export async function getJobsSkillsIntelligence(filters?: {
  sector?: string;
  region?: string;
  recordKind?: string;
  q?: string;
}) {
  const rows = (await db.select().from(jobsSkillsIntelligence)
    .where(eq(jobsSkillsIntelligence.verificationStatus, 'VERIFIED'))
    .orderBy(desc(jobsSkillsIntelligence.lastVerifiedAt))).filter(hasPublicFactualProvenance);

  const query = filters?.q?.trim().toLowerCase() || '';
  const records = rows.filter((row) => {
    const sectorMatches = !filters?.sector || filters.sector === 'all' ||
      row.sector.toLowerCase().includes(filters.sector.toLowerCase());
    const regionMatches = !filters?.region || filters.region === 'all' ||
      row.region.toLowerCase().includes(filters.region.toLowerCase());
    const kindMatches = !filters?.recordKind || filters.recordKind === 'all' ||
      row.recordKind === filters.recordKind;
    const queryMatches = !query || row.title.toLowerCase().includes(query) ||
      row.summary.toLowerCase().includes(query) ||
      row.trainingProvider.toLowerCase().includes(query) ||
      row.skillsRequired.some((skill) => skill.toLowerCase().includes(query));
    return sectorMatches && regionMatches && kindMatches && queryMatches;
  });

  return {
    records,
    sectors: Array.from(new Set(rows.map((row) => row.sector))),
    integrityNotice: 'Vacancy counts are not inferred from skills records. Only evidence-reviewed information is shown.',
    coverageNotice: rows.length === 0
      ? 'No evidence-reviewed jobs and skills records have been collected yet.'
      : 'Only evidence-reviewed records are included. Missing vacancy counts are not estimated.',
  };
}
