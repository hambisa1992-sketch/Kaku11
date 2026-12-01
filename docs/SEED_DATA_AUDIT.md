# KAKU National Data Integrity Audit

Audit date: 2026-12-01

## Decision

KAKU must not contain hardcoded national facts presented as live or verified information. This applies to statistics, prices, rankings, destinations, institutions, projects, infrastructure corridors, and business listings.

Application code may define product behaviour, security rules, labels and domain taxonomies. It must not invent or seed national factual records.

## Changes applied in this branch

- `src/services/seedData.ts` no longer inserts national facts or source-registry entries. A new or empty database remains empty until real data is ingested.
- Removed hardcoded regional and domain profile baselines, city profiles, national asset lists, project baselines, market-price baselines, opportunity leads, corroboration claims, canonical entity/link catalogues, and tourism destination/itinerary examples from their runtime service modules.
- Automatic seed calls were removed from domain, city, asset, benchmark, project, labour, public-service, climate, market, and graph retrieval paths.
- The homepage no longer presents static commodity, heritage, and destination spotlights as current KAKU records.
- The map no longer draws hardcoded infrastructure corridors or a hand-authored national perimeter. It plots only reviewed database coordinates.
- Tourism and business search locations, destination lists, itinerary inputs, and business selectors now derive from database records rather than fixed example locations or business names.
- New factual knowledge records require a safe source URL, publisher, valid publication date, and explicit geographic scope.
- AI-classified collection results remain unverified and pending editorial review.
- Approved community contributions enter National Memory only after the required provenance is supplied.
- Self-submitted businesses remain unverified and pending review. Missing coordinates remain null rather than receiving a default point.
- Project status changes require new source evidence and create a history entry.
- Knowledge revisions preserve the prior version and its source URL, publisher, and geographic scope.
- Economic indicator API refreshes archive the previous value before updating it.
- Search, project, map, tourism, business, and domain retrieval paths filter out seed-reference or unreviewed factual records.

## Evidence and publication standard

Every published factual record must retain:
1. Exact source URL.
2. Publisher or issuing institution.
3. Publication date or reporting period, distinguished from KAKU's collection/check date.
4. Geographic scope.
5. Verification and editorial-review state.
6. Historical versions or snapshots when facts change.

AI discovery is not verification. A source being official or reputable does not automatically verify every claim. Missing values remain unknown or not yet collected; they are never replaced with fabricated numbers, dates, locations, rankings, prices, or business names.

## Legacy database data

This is a code and retrieval audit, not a direct inspection of the production database or every historical record.

Existing database rows are not deleted by this change. Public retrieval now excludes legacy `seed_reference` records and requires verified status for the affected factual datasets. New verification-status columns default to `UNVERIFIED`. Historical rows with ambiguous provenance must be reviewed before being re-published.

No production data has been deleted, and this branch has not been merged or deployed.

## Remaining verification work

- Inspect production database contents and confirm the schema changes apply safely under the current Render/Drizzle deployment process.
- Audit every remaining factual table and every frontend fallback for evidence completeness.
- Verify that all authorized import paths populate publisher, URL, date/reporting period, geographic scope, and status consistently.
- Complete integration tests for source ingestion, contribution approval, AI review, history preservation, map filtering, and empty-data states.
- Confirm the UI visibly distinguishes Verified, Corroborated, Source-reported, Pending Review, Disputed, Outdated, and Unknown.

## Release acceptance

A release is not considered fully compliant until:
- no production-facing path displays hardcoded national factual records;
- all published factual records have traceable provenance and explicit scope;
- AI discoveries cannot bypass human review;
- changed records preserve their earlier versions;
- empty datasets display a clear unknown/not-collected state;
- every dashboard, map, report and search result reads from the shared evidence-backed database.
