import { and, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { businessDirectory, ethiopiaRegions } from '../db/schema.ts';
import { hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';

export interface CoverageAnalytics {
  totalBusinesses: number;
  byRegion: Array<{ region: string; count: number; coverageTier: 'not_assessed'; capital: string }>;
  byCategory: Array<{ category: string; count: number }>;
  missingGaps: string[];
  coverageNotice: string;
}

export async function getRegionalCoverageAnalytics(): Promise<CoverageAnalytics> {
  const [businesses, regions] = await Promise.all([
    db.select().from(businessDirectory).where(and(
      eq(businessDirectory.status, 'active'),
      eq(businessDirectory.verificationStatus, 'VERIFIED'),
    )),
    db.select().from(ethiopiaRegions).where(eq(ethiopiaRegions.verificationStatus, 'VERIFIED')),
  ]);

  const eligibleBusinesses = businesses.filter(hasPublicFactualProvenance);
  const eligibleRegions = regions.filter(hasPublicFactualProvenance);
  const regionCounts: Record<string, number> = {};
  const categoryCounts: Record<string, number> = {};
  for (const business of eligibleBusinesses) {
    regionCounts[business.region] = (regionCounts[business.region] || 0) + 1;
    categoryCounts[business.category] = (categoryCounts[business.category] || 0) + 1;
  }

  const byRegion = eligibleRegions.map((region) => ({
    region: region.name,
    count: regionCounts[region.name] || 0,
    coverageTier: 'not_assessed' as const,
    capital: region.capital,
  }));
  const byCategory = Object.entries(categoryCounts).map(([category, count]) => ({ category, count }));

  return {
    totalBusinesses: eligibleBusinesses.length,
    byRegion,
    byCategory,
    missingGaps: [],
    coverageNotice: eligibleBusinesses.length === 0
      ? 'No evidence-reviewed business listings are currently available. Regional and sector coverage has not yet been assessed.'
      : 'Counts include only evidence-reviewed business listings. Coverage tiers and national gaps are not inferred from listing counts.',
  };
}

export function getOfflineOnboardingSchema() {
  return {
    protocol: 'KAKU-SYNC-JSON-V1',
    description: 'Offline-first registration payload for authorized regional field collection.',
    storageStrategy: 'IndexedDB / encrypted local store; synchronize only through authenticated and rate-limited import endpoints.',
    fields: [
      'offline_client_uuid',
      'agent_id',
      'timestamp_captured',
      'business_name',
      'category_id',
      'region',
      'zone',
      'woreda',
      'city_town',
      'kebele_or_subcity',
      'gps_coordinates',
      'contact_phone',
      'tin_number_or_trade_license_number',
      'photo_hash_checksum',
      'source_publisher',
      'source_url',
      'source_published_at',
      'geographic_scope',
    ],
  };
}

export function getEthiopianPaymentProvidersAnalysis() {
  return {
    providers: [],
    coverageNotice: 'No evidence-reviewed payment provider records have been collected yet. Provider names, fees, account counts, settlement times and integration status are intentionally not estimated.',
  };
}
