import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { publicServices } from '../db/schema.ts';
import { hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';

const SERVICE_NOTICE =
  'KAKU provides independent information only. It does not represent government institutions or execute official transactions. Confirm current requirements and fees with the responsible institution.';

export async function getPublicServices(filters?: {
  category?: string;
  institution?: string;
  q?: string;
}) {
  const rows = (await db.select().from(publicServices)
    .where(eq(publicServices.verificationStatus, 'VERIFIED'))).filter(hasPublicFactualProvenance);
  const query = filters?.q?.trim().toLowerCase() || '';

  const services = rows.filter((service) => {
    const categoryMatches = !filters?.category || filters.category === 'all' ||
      service.category.toLowerCase().includes(filters.category.toLowerCase());
    const institutionMatches = !filters?.institution || filters.institution === 'all' ||
      service.responsibleInstitution.toLowerCase().includes(filters.institution.toLowerCase());
    const queryMatches = !query || service.name.toLowerCase().includes(query) ||
      service.responsibleInstitution.toLowerCase().includes(query) ||
      service.eligibility.toLowerCase().includes(query) ||
      service.requiredDocuments.some((document) => document.toLowerCase().includes(query));
    return categoryMatches && institutionMatches && queryMatches;
  });

  return {
    services,
    categories: Array.from(new Set(rows.map((service) => service.category))),
    platformNotice: SERVICE_NOTICE,
    coverageNotice: rows.length === 0
      ? 'No evidence-reviewed public service records are currently available.'
      : 'Only evidence-reviewed public service records are included.',
  };
}
