# KAKU Product Quality and Page Acceptance Matrix

This document is an engineering acceptance contract for the existing KAKU platform. It is not a claim that every listed feature is already implemented or production-ready.

## Release principles

- Preserve the existing application architecture and database contracts unless a reviewed migration is necessary.
- Never fabricate facts, source links, update timestamps, business ratings, regional coverage, or verification states.
- Every data-bearing page must show provenance, relevant dates, freshness, and an explicit empty/error/stale state.
- Public browsing must work without signing in unless a feature genuinely requires an account.
- Enforce authorization on the server for every privileged operation; hiding a control in the UI is not authorization.
- All primary journeys must work on narrow mobile screens, tablets, laptops, and wide desktop displays.
- Respect reduced-motion settings, keyboard navigation, semantic HTML, visible focus, and sufficient contrast.
- Avoid loading large datasets or expensive AI calls until the visitor requests them.

## Shared page acceptance checklist

- [ ] Page has a clear title, purpose, summary, and primary action.
- [ ] Direct links/deep links and browser refresh work (where routing supports them).
- [ ] Loading, empty, stale, partial-data, offline, and server-error states are understandable.
- [ ] Search, filters, sorting, pagination, and reset behavior work and are keyboard accessible.
- [ ] Dates identify whether they refer to publication, event, collection, or verification.
- [ ] Evidence links point to the exact source supporting the claim; unavailable evidence is not linked to a generic homepage.
- [ ] Unverified, disputed, estimated, analytical, and verified information are visually distinguishable.
- [ ] Mobile/tablet/desktop layouts are tested at representative widths.
- [ ] Reduced-motion and screen-reader checks are performed.
- [ ] API authorization, validation, rate limits, and audit requirements are tested.
- [ ] Unit, integration, and end-to-end tests cover the page's critical journeys.

## Page and domain inventory

| Page / domain | Required customer value | Key acceptance evidence |
|---|---|---|
| Homepage / Intelligence | Explain KAKU, surface timely discoveries, guide visitors to research and domains | First-visit comprehension, working CTAs, responsive hero, real content timestamps |
| AI Research | Evidence-backed answers with uncertainty and citations | Multilingual evaluation set, source attribution, refusal/unknown behavior, latency and cost |
| National Memory | Search and understand changes over time | Version history, as-of dates, corrections, archived sources |
| Knowledge Graph | Explore entities and evidence-backed relationships | Relationship provenance, filters, graph performance, accessible alternative list |
| Domains | Consistent topic hubs for all supported domains | Domain completeness, source coverage, freshness and useful empty states |
| Regional intelligence | Explore federal states and chartered cities, then administrative levels | Authoritative hierarchy, boundary version, region-level coverage and local-language names |
| Ethiopia map | Discover places, projects and infrastructure spatially | Verified coordinates, map attribution, layer controls, mobile interaction |
| Projects and economy | Track project lifecycle and economic indicators | Responsible entity, finance, dates, status provenance, indicator unit and reference period |
| News and developments | Discover current events without misleading freshness | Hourly target monitoring, source health, deduplication, event/publication dates, archive |
| Business marketplace | Find and assess businesses and opportunities | Verification tiers, sponsored disclosure, contact consent, fraud/reporting process |
| Intelligence hub | Convert data into market and sector insight | Methodology, dated inputs, reproducible calculations, limitations |
| Sources registry | Inspect publisher quality and collection health | Publisher identity, feed URL, reliability methodology, last success/failure |
| About and commercial tiers | Understand ownership, independence, pricing and terms | Clear disclosures, accurate features, privacy/terms and no implied government endorsement |
| Admin console | Safely manage sources, records, users and operations | Role tests, least privilege, audit log, destructive-action safeguards |

## Regional intelligence completeness model

The administrative reference dataset must distinguish the 12 regional states and the two chartered cities, while preserving the legal/administrative effective dates and historical changes. Do not assume a static list is a complete regional information system.

For each administrative unit, progressively capture:
- canonical name, local-language names, stable identifier, unit type, parent and effective dates;
- boundary geometry, coordinate reference system, source, license, version and precision;
- population value, estimate/census type, reference date and source;
- economy, production, trade, employment and prices with units and periods;
- roads, rail, aviation, energy, water and digital connectivity;
- education, health and other public-service locations with update dates;
- tourism, heritage, environment, climate exposure and visitor guidance;
- development projects, financing, milestones and source-backed status;
- local businesses and opportunities with verification and consent controls;
- news and historical events linked to the correct place and event date.

Coverage must be measured by administrative unit and data category. A blank field means unknown/not collected, not zero.

## News freshness service levels

- Target hourly polling for eligible news feeds, not a promise that publishers release new material hourly.
- Persist scheduled time, attempt time, last successful collection, result count, failure reason and source health.
- Apply backoff and alerting for repeated failures; do not mark failed polls as fresh.
- Deduplicate by canonical URL, publisher identifiers, content similarity and event clustering.
- Preserve original article metadata and never replace the publisher's publication time with collection time.
- Clearly label corrections, updates, translations and syndicated copies.
- Respect publisher terms, robots policies, copyright limits and rate limits.

## Design system

- Use KAKU deep teal, teal-blue, white and restrained gold consistently.
- Use editorial typography for hierarchy and a highly legible sans-serif for data-heavy interfaces.
- Motion should explain state changes or guide attention, never delay access to information.
- Support reduced motion and low-bandwidth mode.
- Use responsive layouts, touch-sized controls, visible focus, semantic landmarks and accessible charts/tables.
- Avoid decorative dashboards populated with synthetic metrics or placeholder claims.

## Release gates

A page is not marked complete until its checklist is supported by:
1. a code review;
2. passing type checks and production build;
3. unit and integration tests;
4. browser-based mobile and desktop checks;
5. accessibility checks;
6. API/security checks for the relevant routes;
7. a content/provenance audit using real records.

Record the tested commit SHA, environment, commands, results, screenshots or trace artifacts, and unresolved issues for every release.
