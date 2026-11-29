import { db } from '../db/index.ts';
import { opportunityRadarLeads } from '../db/schema.ts';
import { desc } from 'drizzle-orm';

const RETIRED_UNSOURCED_EXAMPLES = new Set([
  'Commercial Oilseed Processing and Export Hub',
  'Solar-Powered Cold Chain Warehousing for Horticultural Export',
]);

export function hasTraceableEvidence(evidence: unknown): evidence is string[] {
  if (!Array.isArray(evidence) || evidence.length === 0) return false;
  return evidence.some((item) => {
    if (typeof item !== 'string') return false;
    const urls = item.match(/https:\/\/[^\s)]+/g) || [];
    return urls.some((url) => {
      try {
        const parsed = new URL(url);
        return parsed.protocol === 'https:' && Boolean(parsed.hostname.includes('.'));
      } catch {
        return false;
      }
    });
  });
}

/**
 * Only return opportunity leads with at least one traceable HTTPS evidence source.
 * Legacy illustrative examples were stored as if they were real leads and are
 * intentionally withheld. No synthetic opportunities or confidence scores are
 * generated when the database has no evidence-backed records.
 */
export async function getOpportunityRadarLeads() {
  const leads = await db.select().from(opportunityRadarLeads).orderBy(desc(opportunityRadarLeads.createdAt));
  return leads
    .filter((lead) => !RETIRED_UNSOURCED_EXAMPLES.has(lead.title) && hasTraceableEvidence(lead.evidence))
    .map((lead) => ({
      ...lead,
      confidenceScore: null,
      evidenceStatus: 'source_linked_unindependently_verified',
    }));
}
