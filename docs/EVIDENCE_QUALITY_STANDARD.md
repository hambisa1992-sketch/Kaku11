# KAKU Evidence Quality Standard

## Purpose

KAKU is an independent intelligence and research platform. A source being registered, collected, official, or reputable does not by itself prove an individual claim. Every published item must make the distinction between source attribution and KAKU verification clear.

## Evidence status meanings

- **Verified**: the specific factual claim was checked against the cited primary evidence and the verification method/date are recorded.
- **Corroborated**: the same material claim is supported by at least two genuinely independent origins. Republishing the same press release does not count as independent corroboration.
- **Source-reported**: the information is attributed to the named publisher/institution, but KAKU has not independently established every claim.
- **Pending Review**: a discovery lead, incomplete excerpt, missing evidence, or item awaiting editorial review. Do not present it as independently verified.
- **Disputed**: credible sources materially disagree; show the competing positions and evidence.
- **Outdated**: the item may once have been accurate but is no longer current for the question being asked.
- **Unverified**: evidence is insufficient or verification has not been performed.
- **Status not specified**: legacy or unknown status. Never silently convert an unknown status to Published or Verified.

## Minimum provenance for a factual record

1. Exact source URL, preferably the specific report, dataset, directive, article, or API series—not a publisher homepage.
2. Publisher/issuing institution and source type (primary data, official statement, independent reporting, academic research, or secondary analysis).
3. Publication date, event date, reporting period, and collection/check date as separate fields where available. Unknown dates remain unknown.
4. Clear data basis: actual, estimate, forecast/projection, target, or reported statement.
5. Geographic and unit definitions, including currency, price basis, calendar/fiscal year, and denominator where relevant.
6. Claim-level evidence excerpt or data series reference. A headline or a source's reputation is not claim-level evidence.
7. Verification status, method, reviewer, and verification date. A status must describe the claim, not the institution.
8. Known limitations, disagreements, missing data, and revision history.

## Data presentation rules

- Never combine calendar-year and fiscal-year growth rates without labeling the period basis.
- Never label a forecast or estimate as an observed actual.
- Display the reference year/period next to each value. Display the source's release date separately from the date KAKU last fetched it.
- Do not use a fetch timestamp as a publication date.
- A missing value is not zero. A missing publication date is not the collection date.
- Preserve the source's precision; avoid false precision from rounded or converted values.
- Explain the meaning and scope of each indicator in plain language.

## Collection rules

- Feed descriptions must be screened for subscription prompts, cookie banners, and other publisher boilerplate. Boilerplate is not article evidence.
- Headline-only collection is a discovery lead. Keep the original link, mark Pending Review, and do not generate a factual summary from the headline alone.
- A usable RSS excerpt may be labeled Source-reported; it is not automatically independently verified.
- HTML headline extraction must not invent article text or publication dates.
- AI classification is a routing aid, not an evidence source or verification action.
- Blocked or inaccessible publisher content must be represented honestly; do not imply full-text review.

## Seed and curated data audit

Seed data is useful as an initial reference, but must be audited before it is presented as verified:
- Confirm every high-impact claim against the exact linked source.
- Replace generic homepage links with exact supporting pages, datasets, legal instruments, or official documents.
- Check all static figures and dates for currentness and consistent reporting periods.
- Confirm every project status, cost, location, responsible institution, and completion date against dated evidence.
- Distinguish planned, under construction, commissioned, operational, suspended, and completed.
- Treat legacy statuses such as PUBLISHED as Source-reported unless an explicit claim-level verification record exists.

## Release acceptance checks

- No subscription/cookie prompt appears as an article summary.
- Headline-only records are Pending Review and visibly identified as discovery references.
- Source-reported does not visually imply Verified.
- Every economic figure exposes its source, reference period, unit, and actual/estimate/forecast basis.
- Forecasts and fiscal-year measures are not mixed with calendar-year actuals.
- High-impact claims use exact source links and have a traceable verification method/date.
- Tests cover feed parsing, boilerplate rejection, unknown dates, and status rendering.


## National data integrity rules (2026-12-01)

- National factual content is never inserted from application-code seed arrays or static frontend fallback records.
- This includes statistics, prices, rankings, destinations, institutions, projects, infrastructure records, payment providers, competitor listings and business profiles.
- Product taxonomies, validation rules, UI labels and security logic may remain code-defined; factual records must be database-backed and source-linked.
- A record cannot be treated as published factual knowledge without a safe source URL, publisher, valid publication date or reporting period, and explicit geographic scope.
- Missing dates, coordinates, publishers and geographic scope remain unknown or null. Collection time must not be substituted for source publication time.
- AI-classified source collection and AI-generated discoveries remain unverified and in editorial review until a human reviewer checks the evidence.
- A business registrant cannot self-assign verification. A resolved appeal does not itself verify a business.
- Changes to knowledge records, project records and collected economic indicators preserve the prior state in history.
- Search, dashboards, maps, reports, tourism discovery and business discovery may display only records that pass their evidence and review filters.
- Empty or incomplete datasets are valid states and must be presented as not yet collected, not filled with plausible examples.


## Research-assistant publication and reasoning gates

The AI research assistant must apply these controls to every response:

1. **Temporal validity:** exclude future-dated sources from factual synthesis and citations. Missing or malformed dates remain unknown and must never be guessed.
2. **Primary-source hierarchy:** use the issuing institution's original release, dataset, law or circular for official policy and statistics. Secondary reporting may establish that a statement was reported, but not independently prove implementation or enforcement.
3. **Claim-level support:** each factual claim must be supported by the cited source, not merely by a source on the same topic. Do not upgrade an announcement into implementation or an incident report into proof of regulatory enforcement.
4. **Quantitative extraction:** capture the exact value, unit, reference period, publication date, geography and source when present. A missing latest value is not proof that no historical value exists.
5. **Inference discipline:** label interpretation as inference and avoid unsupported claims about institutional independence, policy effectiveness, causality or outcomes.
6. **Coverage honesty:** distinguish "not retrieved in this research" from "does not exist". Name the authoritative institution or dataset to consult for the missing observation.
7. **No automatic verification:** AI output does not change source or record verification status and cannot promote a record into National Memory.

Release tests must cover future-dated sources, dated and period-based quantitative observations, unsupported enforcement/independence claims, and the distinction between unavailable latest data and unavailable historical data.
