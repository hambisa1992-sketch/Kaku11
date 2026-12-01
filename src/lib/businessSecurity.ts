export type BusinessWorkspaceRole =
  | 'business_owner'
  | 'business_manager'
  | 'sales_staff'
  | 'support_staff';

export interface BusinessWorkspacePermissions {
  canViewBookings: boolean;
  canViewLeads: boolean;
  canViewTeam: boolean;
  canViewRfqs: boolean;
}

/**
 * Least-privilege workspace policy. Owners and managers administer the full
 * workspace; sales staff see leads and procurement opportunities; support
 * staff see customer bookings only.
 */
export function getBusinessWorkspacePermissions(role: string | null | undefined): BusinessWorkspacePermissions {
  if (role === 'business_owner' || role === 'business_manager') {
    return { canViewBookings: true, canViewLeads: true, canViewTeam: true, canViewRfqs: true };
  }
  if (role === 'sales_staff') {
    return { canViewBookings: false, canViewLeads: true, canViewTeam: false, canViewRfqs: true };
  }
  if (role === 'support_staff') {
    return { canViewBookings: true, canViewLeads: false, canViewTeam: false, canViewRfqs: false };
  }
  return { canViewBookings: false, canViewLeads: false, canViewTeam: false, canViewRfqs: false };
}

/** Public RFQ representations never contain the buyer's direct identifiers. */
export function toPublicRfq<T extends {
  buyerName?: unknown;
  buyerEmail?: unknown;
  buyerPhone?: unknown;
}>(rfq: T): Omit<T, 'buyerName' | 'buyerEmail' | 'buyerPhone'> {
  const {
    buyerName: _buyerName,
    buyerEmail: _buyerEmail,
    buyerPhone: _buyerPhone,
    ...publicRfq
  } = rfq;
  return publicRfq;
}

/**
 * Accepts ISO date-only deadlines (the current UI contract) and parseable
 * timestamp deadlines. Date-only values remain active through that UTC day.
 */
export function isRfqDeadlineActive(deadline: string, now: Date = new Date()): boolean {
  if (typeof deadline !== 'string' || !deadline.trim()) return false;
  const value = deadline.trim();
  if (/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return false;
    return value >= now.toISOString().slice(0, 10);
  }
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && timestamp >= now.getTime();
}
