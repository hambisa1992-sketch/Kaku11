import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { marketIntelligencePrices } from '../db/schema.ts';
import { hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';

export async function getMarketIntelligencePrices(filters?: { category?: string; region?: string }) {
  const rows = await db
    .select()
    .from(marketIntelligencePrices)
    .where(eq(marketIntelligencePrices.verificationStatus, 'VERIFIED'))
    .orderBy(desc(marketIntelligencePrices.createdAt));

  return rows.filter((row) => {
    if (!hasPublicFactualProvenance(row)) return false;
    const categoryMatches = !filters?.category || filters.category === 'all' ||
      row.category.toLowerCase().includes(filters.category.toLowerCase());
    const regionMatches = !filters?.region || filters.region === 'all' ||
      row.region.toLowerCase().includes(filters.region.toLowerCase());
    return categoryMatches && regionMatches;
  });
}
