/**
 * Competitive comparisons are factual claims about external products and businesses.
 * No provider names, feature rankings, pricing, or capability claims are seeded here.
 * The matrix remains empty until source-backed, dated comparison records are reviewed.
 */
export interface CompetitiveCapabilityRecord {
  platformName: string;
  type: string;
  aiNaturalLanguageSearch: boolean;
  trustVerificationNetwork: boolean;
  requestForQuotationEngine: boolean;
  opportunityRadar: boolean;
}

export function getCompetitiveCapabilityMatrix(): CompetitiveCapabilityRecord[] {
  const reviewedRecords: CompetitiveCapabilityRecord[] = [];
  return reviewedRecords;
}
