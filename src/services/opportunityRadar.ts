import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { opportunityRadarLeads } from '../db/schema.ts';

export async function getOpportunityRadarLeads() {
  return db.select().from(opportunityRadarLeads)
    .where(eq(opportunityRadarLeads.verificationStatus, 'VERIFIED'))
    .orderBy(desc(opportunityRadarLeads.createdAt));
}
