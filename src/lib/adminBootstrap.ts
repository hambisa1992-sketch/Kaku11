export interface AdminBootstrapIdentity {
  email?: string | null;
  email_verified?: boolean;
}

/**
 * Admin bootstrap is opt-in: no account receives elevated privileges unless
 * KAKU_ADMIN_EMAIL is explicitly configured and the identity email is verified.
 * Database emptiness must never grant administrator privileges.
 */
export function isInitialAdminCandidate(
  identity: AdminBootstrapIdentity,
  configuredAdminEmail: string | undefined = process.env.KAKU_ADMIN_EMAIL
): boolean {
  const configured = (configuredAdminEmail || '').trim().toLowerCase();
  const candidate = (identity.email || '').trim().toLowerCase();
  return configured.length > 0 && identity.email_verified === true && candidate === configured;
}
