export function getProjectEvidenceDateLabel(evidenceDate: string | null | undefined): string {
  if (!evidenceDate || !Number.isFinite(Date.parse(evidenceDate))) {
    return 'Evidence date not recorded';
  }
  return `Evidence checked ${evidenceDate}`;
}
