import { db } from '../db/index.ts';
import { 
  businessVerifications, 
  businessVerificationItems, 
  businessDirectory,
  businessDirectoryHistory,
  fraudReports,
  businessAppeals,
  auditLogs
} from '../db/schema.ts';
import { eq, desc, and, or, ilike } from 'drizzle-orm';
import { assertFactualProvenance } from '../lib/evidencePolicy.ts';

export const VERIFICATION_DIMENSIONS = [
  { key: 'business_identity', label: 'Business Identity', description: 'Legal entity identity and authorized representatives' },
  { key: 'business_registration', label: 'Business Registration', description: 'Commercial register and responsible authority evidence' },
  { key: 'physical_address', label: 'Physical Address', description: 'Geo-coded location and physical premises audit' },
  { key: 'contact_information', label: 'Contact Information', description: 'Active telephonic, email, and digital channel validation' },
  { key: 'product_evidence', label: 'Product Authenticity / Evidence', description: 'Origin provenance and product authenticity validation' },
  { key: 'service_capability', label: 'Service Capability', description: 'Operational capacity and verified delivery track record' },
  { key: 'licenses', label: 'Professional / Operating Licenses', description: 'Sector-specific regulatory and trade licenses' },
  { key: 'booking_capability', label: 'Booking Capability', description: 'Direct booking readiness and confirmed reservation channel' },
  { key: 'transaction_history', label: 'Transaction History', description: 'Commercial reliability and completed order record' },
  { key: 'customer_feedback', label: 'Customer Feedback', description: 'Verified feedback, absence of unresolved disputes' }
] as const;

export type VerificationStatus = 
  | 'not_submitted' 
  | 'submitted' 
  | 'under_review' 
  | 'verified' 
  | 'rejected' 
  | 'expired' 
  | 'suspended' 
  | 'requires_revalidation';

export async function getBusinessVerification(businessId: number) {
  const result = await db.select().from(businessVerifications).where(eq(businessVerifications.businessId, businessId));
  if (result.length > 0) {
    return result[0];
  }
  return {
    businessId,
    identityVerified: false,
    registrationVerified: false,
    addressVerified: false,
    contactVerified: false,
    licenseVerified: false,
    verificationMethod: 'not_submitted',
    verificationDate: null,
    revalidationRequiredBy: null,
    auditorNotes: 'No business verification evidence has been submitted or reviewed.',
  };
}

export async function getBusinessVerificationDimensions(businessId: number) {
  const items = await db.select().from(businessVerificationItems).where(eq(businessVerificationItems.businessId, businessId));
  
  if (items.length === 0) {
    return [];
  }

  return items;
}

export async function updateVerificationDimensionItem(
  itemId: number,
  params: {
    status: VerificationStatus;
    reviewNotes?: string;
    reviewedBy: string;
    expirationDate?: string;
    sourcePublisher?: string;
    sourceUrl?: string;
    sourcePublishedAt?: string;
    geographicScope?: string;
  }
) {
  const [existing] = await db.select().from(businessVerificationItems).where(eq(businessVerificationItems.id, itemId));
  if (!existing) throw new Error('Verification item not found');

  if (params.status === 'verified') {
    assertFactualProvenance({
      sourceUrl: params.sourceUrl,
      sourcePublisher: params.sourcePublisher,
      publishedAt: params.sourcePublishedAt,
      geographicScope: params.geographicScope,
    });
  }

  const history = (existing.auditHistory as Array<any>) || [];
  const updatedHistory = [
    ...history,
    {
      status: params.status,
      changedBy: params.reviewedBy,
      timestamp: new Date().toISOString(),
      note: params.reviewNotes || 'Status updated by auditor',
      sourcePublisher: params.sourcePublisher || existing.sourcePublisher,
      sourceUrl: params.sourceUrl || existing.sourceUrl,
      sourcePublishedAt: params.sourcePublishedAt || existing.sourcePublishedAt,
      geographicScope: params.geographicScope || existing.geographicScope
    }
  ];

  const [updated] = await db.update(businessVerificationItems)
    .set({
      status: params.status,
      reviewNotes: params.reviewNotes,
      reviewedBy: params.reviewedBy,
      sourcePublisher: params.sourcePublisher || existing.sourcePublisher,
      sourceUrl: params.sourceUrl || existing.sourceUrl,
      sourcePublishedAt: params.sourcePublishedAt || existing.sourcePublishedAt,
      geographicScope: params.geographicScope || existing.geographicScope,
      verificationDate: params.status === 'verified' ? new Date().toISOString().slice(0, 10) : existing.verificationDate,
      expirationDate: params.expirationDate || existing.expirationDate,
      auditHistory: updatedHistory
    })
    .where(eq(businessVerificationItems.id, itemId))
    .returning();

  return updated;
}

// Fraud & Safety Workflows
export async function submitFraudReport(data: {
  targetType: 'business' | 'review' | 'quotation' | 'claim';
  targetId: string;
  reportType: 'duplicate_listing' | 'suspicious_listing' | 'fake_review' | 'impersonation' | 'customer_complaint';
  reporterEmail: string;
  reporterPhone?: string;
  description: string;
  evidenceUrl?: string;
}) {
  const [report] = await db.insert(fraudReports).values({
    ...data,
    status: 'pending_moderation',
  }).returning();
  return report;
}

export async function getFraudReports() {
  return await db.select().from(fraudReports).orderBy(desc(fraudReports.createdAt));
}

export async function resolveFraudReport(
  reportId: number, 
  decision: { status: 'under_investigation' | 'action_taken' | 'dismissed'; moderatorNotes: string; reviewedBy: string }
) {
  const [updated] = await db.update(fraudReports)
    .set({
      status: decision.status,
      moderatorNotes: decision.moderatorNotes,
      reviewedBy: decision.reviewedBy,
      resolvedAt: new Date()
    })
    .where(eq(fraudReports.id, reportId))
    .returning();

  // If action_taken and targetType is business, update business status to suspended
  if (decision.status === 'action_taken' && updated.targetType === 'business') {
    const bizId = Number(updated.targetId);
    if (!isNaN(bizId)) {
      await db.update(businessDirectory)
        .set({ status: 'suspended', verificationStatus: 'DISPUTED' })
        .where(eq(businessDirectory.id, bizId));
    }
  }

  return updated;
}

// Business Appeals Workflows
export async function submitBusinessAppeal(data: {
  businessId: number;
  appealReason: string;
  justification: string;
  evidenceFiles?: string[];
}) {
  const [appeal] = await db.insert(businessAppeals).values({
    ...data,
    status: 'submitted',
  }).returning();
  return appeal;
}

export async function getBusinessAppeals() {
  return await db.select().from(businessAppeals).orderBy(desc(businessAppeals.createdAt));
}

export async function resolveBusinessAppeal(
  appealId: number,
  decision: { status: 'approved' | 'rejected'; reviewerNotes: string; reviewedBy: string }
) {
  const [updated] = await db.update(businessAppeals)
    .set({
      status: decision.status,
      reviewerNotes: decision.reviewerNotes,
      reviewedBy: decision.reviewedBy,
      resolvedAt: new Date()
    })
    .where(eq(businessAppeals.id, appealId))
    .returning();

  if (decision.status === 'approved') {
    // Appeal approval resolves the appeal only; it does not verify the business.
    // Preserve the prior listing state before returning it to evidence review.
    const [business] = await db.select().from(businessDirectory)
      .where(eq(businessDirectory.id, updated.businessId)).limit(1);
    if (business) {
      await db.insert(businessDirectoryHistory).values({
        businessId: business.id,
        snapshot: business as unknown as Record<string, unknown>,
        sourcePublisher: business.sourceName,
        sourceUrl: business.sourceUrl,
        sourcePublishedAt: business.sourcePublishedAt,
        geographicScope: business.geographicScope,
        changeReason: 'Business appeal approved; listing returned to pending evidence review without automatic verification.',
        changedBy: decision.reviewedBy,
      });
      await db.update(businessDirectory)
        .set({ status: 'pending_review', verificationStatus: 'UNVERIFIED' })
        .where(eq(businessDirectory.id, updated.businessId));
    }
  }

  return updated;
}

// Automated Duplicate Detection
export async function detectDuplicateBusinesses(name: string, phone: string, city: string) {
  const normName = name.trim().toLowerCase();
  const allBusinesses = await db.select().from(businessDirectory);
  
  const matches = allBusinesses.filter((b) => {
    const nameMatch = b.name.toLowerCase().includes(normName) || normName.includes(b.name.toLowerCase());
    const phoneMatch = b.contactPhone.replace(/\D/g, '') === phone.replace(/\D/g, '');
    const cityMatch = b.cityTown.toLowerCase() === city.trim().toLowerCase();
    return (nameMatch && cityMatch) || phoneMatch;
  });

  return matches;
}
