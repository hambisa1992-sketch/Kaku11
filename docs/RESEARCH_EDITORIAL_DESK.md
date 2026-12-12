# KAKU Ethiopia — Research Editorial Desk

## Purpose

The Research Editorial Desk is the human review workspace for knowledge records awaiting publication or carrying a disputed status. It uses the existing authenticated administration API and existing audit log. This release does not introduce a second publication store or silently publish AI output.

## Editorial sequence

1. **Discover** — a source collector, researcher or AI-assisted workflow identifies a candidate.
2. **Capture** — record the original source URL, issuing publisher, actual source publication date, geographic scope and reporting period separately.
3. **Inspect** — open the original source and confirm that it supports the exact claim being considered. A URL being reachable is not proof that its content supports the claim.
4. **Classify** — distinguish a verified fact, corroborated claim, official announcement, estimate, forecast, opinion, outdated record or disputed claim.
5. **Decide** — an authorised editor records a reason and chooses verified, corroborated, disputed or archive/reject handling through the existing verification endpoint.
6. **Audit** — the authenticated action is recorded in the existing audit log. Public retrieval continues to apply the evidence-provenance gate.

## Minimum review checklist

- Original source URL is available and relevant to the claim.
- Publisher / issuing institution is identified.
- Actual publication date is recorded; reporting period is a separate field.
- Geographic scope is explicit and appropriate.
- The editor's decision and rationale are recorded.
- Disputed, incomplete, future-dated or otherwise ineligible material is not promoted to public factual retrieval.

## Decision rules

- Metadata completeness is necessary but not sufficient for approval.
- AI-generated summaries and OpenAlex metadata are discovery aids, not proof.
- Do not infer a publication date from a reporting period or a publication year alone.
- An official announcement establishes what an institution announced; it does not by itself establish implementation or outcomes.
- Estimates and forecasts must retain those labels.
- Preserve prior versions and audit history when records are revised.
- Unknown values remain unknown; do not fill gaps with plausible guesses.

## Current release boundary

The desk presents the existing pending and disputed National Memory queues and routes decisions through the existing authenticated review endpoint. It does not yet persist raw OpenAlex candidates as editorial records; those candidates remain research-response context until a dedicated candidate-intake API and provenance-preserving storage are implemented. No new database migration is required for this UI-only stage.
