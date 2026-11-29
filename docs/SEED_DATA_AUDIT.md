# KAKU Seed Data Audit — First Pass

Audit date: 2026-11-29  
Scope: static seed definitions in `src/services/seedData.ts`, the evidence-status presentation, and the collection path. This is a source-code audit, not a direct inspection of every production database row or every external publisher page.

## Findings and corrective actions

### 1. Undated macroeconomic seed values

The initial seed contained:
- Real GDP growth: 7.1%, with no explicit reference year.
- Nominal GDP: $163.7B, with no explicit reference year.
- Population: 126.5M, with no explicit reference year.

These values could be mistaken for current figures. The initial seed now withholds them until a successful World Bank API refresh and labels them Pending Review. The World Bank API collector writes the actual reference year into `reportingPeriod` when it successfully retrieves a value.

The corresponding correction also applies to existing rows only when `data_origin = seed_reference`. Live API values are explicitly excluded and will not be overwritten.

### 2. High-impact policy indicators with generic source URLs

The seeded NBE exchange-rate regime and IMF ECF indicators linked to institutional landing pages rather than the exact directive/press release or program document. They are now Pending Review until exact supporting documents and currentness checks are attached. Existing seed-reference rows receive the same narrow correction; live API rows are not affected.

### 3. Curated briefings without sufficient claim-level evidence

The following eight seed briefings were marked Pending Review:
- Major exports and agricultural commodity profile
- Foreign investment establishment guide
- UNESCO heritage and tourism destinations
- Geography, federal regions, history and languages overview
- Higher education, public universities and TVET overview
- Public health infrastructure overview
- Living and working in Addis Ababa guide
- Telecommunications liberalization and digital finance

The investment guide is especially consequential: its capital thresholds and market-access statements need to be checked against the current investment proclamation, regulations, directives, and sector-specific restrictions. A general EIC homepage is not adequate legal evidence.

The export profile had only one broad World Bank overview reference for a detailed ranking of export commodities. That is insufficient to establish the full merchandise-export basket and relative ranking. It remains Pending Review until the claims are tied to current trade statistics and exact sources.

The FX reform briefing remains Disputed in the seed baseline; its supporting source links also need to be replaced with exact evidence documents.

### 4. Collection evidence

- RSS/Atom descriptions now pass through a boilerplate filter for common paywall, subscription, cookie, and access prompts.
- An RSS headline with no usable excerpt remains discoverable but is Pending Review and explicitly described as headline-only.
- HTML headline-only collection is always Pending Review. KAKU no longer uses an AI-generated interpretation of a headline as the record summary or article evidence.
- A usable feed excerpt is labeled Source-reported, not Verified. AI classification remains a routing aid, not verification.

### 5. Status language

The legacy `PUBLISHED` status is now displayed as **Source-reported**, with a tooltip explaining that publication by a source does not mean KAKU independently verified each claim. Unknown statuses display as **Status not specified**, rather than silently defaulting to Published.

The distinction between KAKU's last-check date and the publisher's release date is also explicit in the economic snapshot.

## Remaining audit work

This first pass does not certify the whole platform. The following work remains:
1. Inspect production database rows and all 12 domain bundles for stale seed records, generic URLs, missing dates, unsupported verification statuses, and AI-generated summaries.
2. Replace landing-page links with exact source documents, legal instruments, datasets, and article URLs.
3. Verify every material economic indicator's source series, unit, reference period, release date, and actual/estimate/forecast basis.
4. Audit project status, cost, location, implementation dates, and responsible institutions against dated primary evidence.
5. Check that corroboration counts genuinely independent origins rather than syndicated or press-release copies.
6. Review all high-impact legal, investment, health, public-service, and safety content with appropriate primary sources and editorial review.

## Safety of database correction

The code applies the narrow legacy corrections during seed initialization only to rows whose origin is still `seed_reference`. It does not overwrite `live_api` indicator values or non-seed knowledge records. No schema migration is introduced.
