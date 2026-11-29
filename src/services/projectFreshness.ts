const MAX_PROJECT_VERIFICATION_AGE_MS = 365 * 24 * 60 * 60 * 1000;

export function isProjectVerificationStale(lastVerifiedAt: string, now = Date.now()): boolean {
  const verifiedAt = Date.parse(lastVerifiedAt);
  return !Number.isFinite(verifiedAt) || now - verifiedAt > MAX_PROJECT_VERIFICATION_AGE_MS;
}
