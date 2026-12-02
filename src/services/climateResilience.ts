import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { climateResilienceIntel } from '../db/schema.ts';
import { hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';

const EMERGENCY_NOTICE =
  'KAKU is not an official emergency warning or evacuation service. Consult current alerts from the responsible authorities.';

export async function getClimateResilienceIntel(filters?: {
  hazardOrDomain?: string;
  region?: string;
  q?: string;
}) {
  const rows = (await db.select().from(climateResilienceIntel)
    .where(eq(climateResilienceIntel.verificationStatus, 'VERIFIED'))
    .orderBy(desc(climateResilienceIntel.lastVerifiedAt))).filter(hasPublicFactualProvenance);

  const query = filters?.q?.trim().toLowerCase() || '';
  const records = rows.filter((row) => {
    const hazardMatches = !filters?.hazardOrDomain || filters.hazardOrDomain === 'all' ||
      row.hazardOrDomain === filters.hazardOrDomain;
    const regionMatches = !filters?.region || filters.region === 'all' ||
      row.region.toLowerCase().includes(filters.region.toLowerCase());
    const queryMatches = !query || row.title.toLowerCase().includes(query) ||
      row.summary.toLowerCase().includes(query) ||
      row.agriculturalImpact.toLowerCase().includes(query);
    return hazardMatches && regionMatches && queryMatches;
  });

  return {
    records,
    domains: Array.from(new Set(rows.map((row) => row.hazardOrDomain))),
    emergencyDisclaimer: EMERGENCY_NOTICE,
    coverageNotice: rows.length === 0
      ? 'No evidence-reviewed climate and resilience records are currently available.'
      : 'Only evidence-reviewed records are included.',
  };
}
