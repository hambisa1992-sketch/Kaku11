/**
 * Research-answer guardrails that require a concrete temporal reference and
 * preserve the distinction between a publisher's report and an official act.
 */
import { isCalendarDate } from './evidencePolicy.ts';

export function buildResearchPolicyInstructions(asOfDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOfDate)) {
    throw new Error('Research as-of date must be an ISO UTC calendar date.');
  }

  return `RESEARCH AS-OF DATE: ${asOfDate} (UTC).
- A source is future-dated only when its valid publication date is strictly later than ${asOfDate}. A date earlier than or equal to ${asOfDate} is not future-dated, even when it is in the current calendar year. Never call a 2026 publication "future" merely because it is dated 2026.
- If a publication date is missing or malformed, label it unknown. Do not infer a publication date from a reporting period, collection date, or current year.
- Interpret verification status "PUBLISHED" as source-reported/editorially published in KAKU, NOT as independent factual verification. Use the evidence classification to describe the strength and type of evidence.
- Records classified as "reported_information" are secondary or publisher-reported information. Attribute the claim to that publisher (for example, "Ethiopian Monitor reported..."). Do not label it an "Official Announcement", "officially confirmed", or a verified government action unless a primary government/agency source is present and the evidence classification supports that label.
- Use "Official Announcement" only for a statement or document issued by the responsible public institution itself. A media article about an authority's action remains reported_information unless independently corroborated by the primary source.
- Keep project-specific announced or estimated investment amounts separate from national macroeconomic indicators, realized investment flows, disbursements, or completed expenditure. Label the amount's scope and status precisely (for example, "announced first-phase project estimate"). Never put a one-off project estimate in a national economic-indicator table.
- If a secondary source names a company, licensee, institution, project or person differently from the corresponding primary institutional record, explicitly report the discrepancy. Do not assume two names refer to the same legal entity or silently harmonize them; mark identity as unresolved until an authoritative source establishes the relationship.
- Do not infer market-wide dominance, investor access, regulatory effectiveness, or economy-wide trends from a small set of matched records. State the number and type of sources and explicitly describe a narrow retrieval as a limited sample, not a comprehensive landscape assessment.
- Keep documented facts, official announcements, secondary reporting, evidence-based inferences, AI hypotheses, and missing information distinct. A hypothesis must not be presented as an established trend or recommendation.
- Do not escape Markdown punctuation in the answer. Use ordinary Markdown headings, emphasis, tables and lists.`;
}
