import { and, desc, eq, ilike, ne, or } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { nationalAssets } from '../db/schema.ts';
import { hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';

export type AssetOperationalStatus =
  | 'operational'
  | 'under_construction'
  | 'planned'
  | 'proposed'
  | 'potential_opportunity';

export async function getNationalAssets(filters?: {
  category?: string;
  status?: string;
  region?: string;
  q?: string;
}) {
  const conditions = [
    eq(nationalAssets.verificationStatus, 'VERIFIED'),
    ne(nationalAssets.dataOrigin, 'seed_reference'),
  ];
  if (filters?.category && filters.category !== 'all') {
    conditions.push(eq(nationalAssets.assetCategory, filters.category));
  }
  if (filters?.status && filters.status !== 'all') {
    conditions.push(eq(nationalAssets.operationalStatus, filters.status));
  }
  if (filters?.region && filters.region !== 'all') {
    conditions.push(ilike(nationalAssets.region, `%${filters.region}%`));
  }
  if (filters?.q?.trim()) {
    const pattern = `%${filters.q.trim()}%`;
    const match = or(
      ilike(nationalAssets.name, pattern),
      ilike(nationalAssets.summary, pattern),
      ilike(nationalAssets.responsibleInstitution, pattern),
      ilike(nationalAssets.locationName, pattern),
    );
    if (match) conditions.push(match);
  }

  const assets = (await db.select().from(nationalAssets)
    .where(and(...conditions))
    .orderBy(desc(nationalAssets.id))).filter(hasPublicFactualProvenance);
  const all = (await db.select().from(nationalAssets).where(and(
    eq(nationalAssets.verificationStatus, 'VERIFIED'),
    ne(nationalAssets.dataOrigin, 'seed_reference'),
  ))).filter(hasPublicFactualProvenance);

  return {
    assets,
    statusSummary: {
      operational: all.filter((asset) => asset.operationalStatus === 'operational').length,
      under_construction: all.filter((asset) => asset.operationalStatus === 'under_construction').length,
      planned: all.filter((asset) => asset.operationalStatus === 'planned').length,
      proposed: all.filter((asset) => asset.operationalStatus === 'proposed').length,
      potential_opportunity: all.filter((asset) => asset.operationalStatus === 'potential_opportunity').length,
      total: all.length,
    },
    coverageNotice: all.length === 0
      ? 'No evidence-reviewed national asset records are currently available.'
      : 'Only evidence-reviewed asset records are included.',
  };
}
