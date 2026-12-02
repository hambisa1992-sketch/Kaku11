# KAKU Ethiopia — Screen-by-Screen Evidence-State Review

Review branch: `feat/stage1-security-foundation`

Review purpose: verify how each public and editorial screen should behave when its database contains (1) reviewed source-backed records, (2) incomplete or pending evidence, or (3) no eligible records.

This is a source-code and UI-state review. It is not a claim that every page has been visually browser-tested at every viewport. Cloudflare branch/commit previews are now isolated from the production Render API. They require an explicitly configured non-production staging `VITE_API_BASE_URL` before live records or write workflows can be tested. Do not use a frontend-only preview as a substitute for an isolated staging backend.

## Shared visual language

- Reviewed factual records: show the record with its verification label, source publisher, source URL, publication/reporting date, geographic scope, and relevant historical context.
- Incomplete records: keep them out of public factual search, maps, reports, and recommendation lists. Show them in the authenticated editorial queue with missing metadata called out.
- No eligible records: show a neutral empty state that says what has not been collected. Never show fabricated cards, zero-valued national statistics, example businesses, sample destinations, or placeholder coordinates.
- API/service failures: show an error or service-unavailable state, not a misleading “no records exist” statement.
- Commercial listings remain visually separate from independent factual research and AI answers.

## State storyboard

```mermaid
flowchart LR
  A["Evidence arrives"] --> B{"Provenance complete?"}
  B -->|No| C["Editorial queue
Missing evidence called out"]
  B -->|Yes| D{"Human review passed?"}
  D -->|No / disputed| C
  D -->|Yes| E["Public record card
Source + date + scope + status"]
  F["No eligible records"] --> G["Neutral not-yet-collected state"]
  C -->|Evidence completed and reviewed| E
```

## Public screens

| Screen / route | Reviewed record state | Incomplete evidence state | No-record state |
|---|---|---|---|
| Intelligence home — `/intelligence` | Research workspace, sourced economic indicators and published knowledge cards | Pending AI discoveries are not presented as verified developments; editorial review is separate | Economic snapshot explains no source-reviewed indicators; Knowledge Explorer shows no published records |
| National Memory — `/national-memory` | Dated records with classification, publisher, source and version history | Pending, disputed and incomplete records stay in the editorial queue | Archive empty state explains that only published records appear |
| Coverage & gaps — National Memory tab | Coverage derived from reviewed region, sector and domain records | Unknown scope is not counted as verified coverage | Empty region/sector coverage notices; no fixed regional list is manufactured |
| Cities — National Memory tab | City dossier from a reviewed city profile and linked evidence | Unreviewed city profiles and unsupported population/coordinates remain hidden | No reviewed city profiles message; no default city is selected |
| National assets — National Memory tab | Source-backed asset profiles and lifecycle states | Missing capacity, cost, coordinates or source dates remain unknown | Explicit empty state for current filter |
| International benchmarks — National Memory tab | Comparable indicator series with same definitions and reporting periods | Missing country/period values remain unavailable; no interpolated values or peer ranking | No comparable source-reviewed indicators message |
| Observatory — National Memory tab | Project lifecycle, source date and archived status changes | Announcements are not confused with construction or completion | No source-reviewed project lifecycle records message |
| Jobs & skills — National Memory tab | Dated demand/training records with source links | Missing live vacancy data remains disclosed | No reviewed jobs/skills records message |
| Public services — National Memory tab | Institution, official channel, eligibility, steps, fees and scope linked to sources | Missing current procedures or fees are not inferred | No source-reviewed public service guides message |
| Climate & resilience — National Memory tab | Observation period, location, source and review status | Missing observation periods and monitoring gaps are disclosed | No reviewed climate records message; not an emergency alert |
| Knowledge Graph — `/knowledge-graph` | Evidence-backed entities, links and source-linked dossiers | Unreviewed entities and links are excluded | Entity registry and detail panel show distinct empty states |
| Claim corroboration — Knowledge Graph tab | Claims show independent source origins and disputes | Single-origin or unreviewed claims are not presented as corroborated | No claims ready for corroboration message |
| Business & opportunities — Knowledge Graph tab | Reviewed commercial listings separated from public knowledge | Pending listings do not appear as verified commercial opportunities | No reviewed commercial listings message |
| Domains — `/domains/:domain` | Domain profiles and records loaded from the shared database | Unsupported profiles/claims are excluded; domain taxonomy labels are application configuration | Knowledge section explains no matching published records |
| Business marketplace — `/marketplace` | Reviewed business profile, location and verification status | New registrations remain pending review and are not shown as verified suppliers | Directory empty state distinguishes no public listings from filter mismatch |
| Intelligence Hub — `/intelligence-hub` | Source-backed RFQs, supplier records, coverage, payment and competitor comparisons | Missing commercial or regional evidence is disclosed; buyer contact details remain private | Existing RFQ, leads, coverage and competitor empty states are used |
| Projects & Map — `/projects` | Map plots only reviewed coordinates; project cards show lifecycle and source | No point is plotted when geographic evidence is incomplete | Map says no reviewed coordinates; project tracker says no reviewed projects |
| Tourism — `/tourism` | Destination profile with documented photos, access, services and sources | Missing photographs, transport, accommodation, guides and visitor details are explicitly identified | Tourism catalogue explains no destination profiles are currently published |
| Sources — `/sources` | Source registry and collection health, with latest collection results | Failed or inaccessible sources show operational status and errors | No successful collection state is distinguished from an empty factual database |
| About — `/about` | Product scope, access and commercial-tier information | Commercial claims must not imply factual verification | Product information remains available even when national records are empty |

## Editorial screen

| Screen / route | Reviewed record state | Incomplete evidence state | No-record state |
|---|---|---|---|
| Admin Console — `/admin` | Editors can inspect and revise records with new evidence and history | Queue cards now show publisher, source URL, publication date/reporting period and geographic scope; missing evidence is called out | Empty review queue is an operational state, not proof that national information is complete |
| Community submissions — Admin tab | Approved contributions enter National Memory as source-reported, not automatically verified | Approval is blocked until publisher, URL, date and scope are supplied; business listings use their dedicated verification flow | Clear no-submissions message |
| Source collection — Admin tab | Collection jobs show fetched, inserted, duplicate and failure counts | Headline-only or AI-classified records remain pending review | No registered sources is shown as a source-setup gap |

## Visual review routes

The Cloudflare Pages deployment attached to the reviewed PR commit was:

- Preview: https://971d684c.kaku-ethiopia.pages.dev
- Branch preview: https://feat-stage1-security-foundat.kaku-ethiopia.pages.dev

Routes to inspect in that preview:

1. `/` — Intelligence home
2. `/national-memory` — National Memory and its nine sub-tabs
3. `/knowledge-graph` — entity graph, corroboration and commercial listings
4. `/domains/economy` — domain page (repeat for each configured domain)
5. `/marketplace` — business directory
6. `/intelligence-hub` — commercial and market intelligence
7. `/projects` — map and national project tracker
8. `/tourism` — destination discovery
9. `/sources` — source registry
10. `/about` — product and access information
11. `/admin` — authenticated editorial console

## Findings and remaining limits

- Explicit empty states were added or improved for the knowledge graph, map, project tracker, business directory, National Memory, regional/sector coverage, city profiles, assets, benchmarks, observatory, jobs/skills, public services, climate/resilience, source registry and commercial tiers.
- The map no longer uses a fixed national bounding box or hardcoded latitude/longitude graticule; its viewport is derived from the current reviewed coordinates only.
- The tourism catalogue, Knowledge Explorer, and several Intelligence Hub sections already had empty or coverage-gap notices.
- The editor queue now exposes missing source metadata, and direct knowledge creation no longer offers self-assigned VERIFIED or CORROBORATED states.
- Community contribution intake now requires source publisher, publication date, source URL, geographic scope and a user-supplied region/locality; it no longer defaults an unknown region to “National”.
- The benchmark peer selector now derives available peers from returned comparison records rather than a fixed peer-country list.
- The National Memory city view no longer defaults to a hardcoded city.
- Added `.github/workflows/visual-review.yml` and `scripts/capture-visual-review.mjs` to capture all ten public routes at desktop and mobile sizes, plus the top and bottom of the contribution evidence form, and upload a 14-day GitHub Actions screenshot artifact.
- Visual review run #47 completed successfully: 20 route/viewport results returned HTTP 200, with zero uncaught page errors and zero failed script resources; 24 PNG screenshots were uploaded.
- Screenshots are taken from the immutable Cloudflare deployment URL resolved from the latest successful PR deployment comment, not the mutable branch alias. This records the current preview state and browser errors; it does not synthesize real national facts.
- The screenshot workflow captures the current frontend and any configured staging data. Without a staging API, pages should show explicit API-unavailable/empty states rather than falling back to production records. Incomplete editorial records are documented as a separate authenticated queue state; a fully isolated three-state data-fixture run still requires a disposable staging API/database.
- This document records expected visual states from the code. The current Pages preview must not be treated as an isolated staging environment.
- Production schema and legacy rows remain uninspected. No production migration, merge or deployment is authorized by this review.
