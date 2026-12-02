import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { opportunityRadarLeads } from '../db/schema.ts';
import { hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';

export async function getOpportunityRadarLeads() {
  return (await db.select().from(opportunityRadarLeads)
    .where(eq(opportunityRadarLeads.verificationStatus, 'VERIFIED'))
    .orderBy(desc(opportunityRadarLeads.createdAt))).filter(hasPublicFactualProvenance);
}
