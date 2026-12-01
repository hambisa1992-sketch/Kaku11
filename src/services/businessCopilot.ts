import { db } from '../db/index.ts';
import { 
  businessDirectory, 
  businessBookings, 
  businessRfqs, 
  businessLeads, 
  businessTeamMembers 
} from '../db/schema.ts';
import { eq, desc, and } from 'drizzle-orm';
import { getBusinessWorkspacePermissions, toPublicRfq } from '../lib/businessSecurity.ts';

export interface BusinessLeadInput {
  businessId: number;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  serviceRequested: string;
  stage?: 'new_lead' | 'contacted' | 'negotiation' | 'won' | 'lost';
  estimatedValue?: string;
  notes?: string;
}

export async function getBusinessWorkspaceRole(businessId: number, userUid: string): Promise<string | null> {
  if (!userUid) return null;
  const [business] = await db
    .select({ ownerUid: businessDirectory.ownerUid })
    .from(businessDirectory)
    .where(eq(businessDirectory.id, businessId))
    .limit(1);
  if (!business) return null;
  if (business.ownerUid === userUid) return 'business_owner';

  const [membership] = await db
    .select({ role: businessTeamMembers.role })
    .from(businessTeamMembers)
    .where(and(eq(businessTeamMembers.businessId, businessId), eq(businessTeamMembers.userUid, userUid)))
    .limit(1);
  if (!membership) return null;
  return getBusinessWorkspacePermissions(membership.role).canViewBookings ||
    getBusinessWorkspacePermissions(membership.role).canViewLeads ||
    getBusinessWorkspacePermissions(membership.role).canViewTeam ||
    getBusinessWorkspacePermissions(membership.role).canViewRfqs
    ? membership.role
    : null;
}

export async function hasBusinessWorkspaceAccess(businessId: number, userUid: string): Promise<boolean> {
  return (await getBusinessWorkspaceRole(businessId, userUid)) !== null;
}

export async function hasBusinessWorkspaceRoleAccess(
  businessId: number,
  userUid: string,
  allowedRoles: string[],
): Promise<boolean> {
  const role = await getBusinessWorkspaceRole(businessId, userUid);
  return role === 'business_owner' || Boolean(role && allowedRoles.includes(role));
}

export async function hasLeadWorkspaceRoleAccess(
  leadId: number,
  userUid: string,
  allowedRoles: string[],
): Promise<boolean> {
  if (!userUid) return false;
  const [lead] = await db.select({ businessId: businessLeads.businessId })
    .from(businessLeads)
    .where(eq(businessLeads.id, leadId))
    .limit(1);
  return lead ? hasBusinessWorkspaceRoleAccess(lead.businessId, userUid, allowedRoles) : false;
}

export async function hasLeadWorkspaceAccess(leadId: number, userUid: string): Promise<boolean> {
  if (!userUid) return false;
  const [lead] = await db.select({ businessId: businessLeads.businessId })
    .from(businessLeads)
    .where(eq(businessLeads.id, leadId))
    .limit(1);
  return lead ? hasBusinessWorkspaceAccess(lead.businessId, userUid) : false;
}

export async function getBusinessWorkspaceData(businessId: number, userUid: string) {
  const [business] = await db.select().from(businessDirectory).where(eq(businessDirectory.id, businessId));
  if (!business) throw new Error('Business not found');

  const role = await getBusinessWorkspaceRole(businessId, userUid);
  if (!role) throw new Error('Business workspace access denied');
  const permissions = getBusinessWorkspacePermissions(role);

  const [bookings, leads, team, allRfqs] = await Promise.all([
    permissions.canViewBookings
      ? db.select().from(businessBookings).where(eq(businessBookings.businessId, businessId)).orderBy(desc(businessBookings.createdAt))
      : Promise.resolve([]),
    permissions.canViewLeads
      ? db.select().from(businessLeads).where(eq(businessLeads.businessId, businessId)).orderBy(desc(businessLeads.createdAt))
      : Promise.resolve([]),
    permissions.canViewTeam
      ? db.select().from(businessTeamMembers).where(eq(businessTeamMembers.businessId, businessId))
      : Promise.resolve([]),
    permissions.canViewRfqs
      ? db.select().from(businessRfqs).orderBy(desc(businessRfqs.createdAt))
      : Promise.resolve([]),
  ]);

  const categoryRfqs = allRfqs
    .filter((rfq) =>
      rfq.category.toLowerCase().includes(business.category.toLowerCase()) ||
      business.category.toLowerCase().includes(rfq.category.toLowerCase())
    )
    .map(toPublicRfq);

  const totalInquiries = bookings.length;
  const completedBookings = bookings.filter((booking) =>
    booking.status === 'completed' || booking.status === 'confirmed_by_business'
  ).length;
  const conversionRate = totalInquiries > 0 ? Math.round((completedBookings / totalInquiries) * 100) : 0;
  const activeLeadsCount = leads.filter((lead) => lead.stage !== 'won' && lead.stage !== 'lost').length;
  const wonLeadsCount = leads.filter((lead) => lead.stage === 'won').length;

  return {
    business,
    role,
    permissions,
    bookings,
    leads,
    team,
    categoryRfqs,
    analytics: {
      totalInquiries,
      completedBookings,
      conversionRate,
      activeLeadsCount,
      wonLeadsCount,
      estimatedPipelineValue: leads
        .filter((lead) => lead.stage !== 'lost')
        .reduce((sum, lead) => sum + (parseFloat(lead.estimatedValue?.replace(/[^\\d.-]/g, '') || '0') || 0), 0),
      averageResponseTimeHours: totalInquiries > 0 ? 3.5 : 0,
      listingViews: 142 + (business.id * 18),
    },
  };
}

export async function createBusinessLead(input: BusinessLeadInput) {
  const [lead] = await db.insert(businessLeads).values({
    businessId: input.businessId,
    contactName: input.contactName,
    contactEmail: input.contactEmail,
    contactPhone: input.contactPhone,
    serviceRequested: input.serviceRequested,
    stage: input.stage || 'new_lead',
    estimatedValue: input.estimatedValue || null,
    notes: input.notes || null,
    activityHistory: [
      {
        action: 'LEAD_CREATED',
        note: 'Lead logged in KAKU Business Copilot workspace',
        timestamp: new Date().toISOString(),
        actor: 'system'
      }
    ]
  }).returning();
  return lead;
}

export async function updateLeadStage(
  leadId: number, 
  stage: 'new_lead' | 'contacted' | 'negotiation' | 'won' | 'lost',
  note: string,
  actor: string
) {
  const [existing] = await db.select().from(businessLeads).where(eq(businessLeads.id, leadId));
  if (!existing) throw new Error('Lead not found');

  const history = (existing.activityHistory as Array<any>) || [];
  const updatedHistory = [
    ...history,
    {
      action: `STAGE_CHANGED_TO_${stage.toUpperCase()}`,
      note: note || `Stage updated to ${stage}`,
      timestamp: new Date().toISOString(),
      actor
    }
  ];

  const [updated] = await db.update(businessLeads)
    .set({
      stage,
      activityHistory: updatedHistory,
      updatedAt: new Date()
    })
    .where(eq(businessLeads.id, leadId))
    .returning();

  return updated;
}

export async function addBusinessTeamMember(data: {
  businessId: number;
  userUid: string;
  email: string;
  name: string;
  role: 'business_owner' | 'business_manager' | 'sales_staff' | 'support_staff';
}) {
  const [member] = await db.insert(businessTeamMembers).values(data).returning();
  return member;
}
