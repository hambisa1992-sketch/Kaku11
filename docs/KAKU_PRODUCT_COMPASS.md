# KAKU Ethiopia — Product Compass & Acceptance Standard

**Positioning:** Independent intelligence for Ethiopia  
**Core promise:** See Ethiopia with greater clarity.  
**Product principle:** Connect evidence across domains so people can understand Ethiopia and make better-informed decisions.

## 1. Vision

Become a trusted, independent national intelligence and knowledge platform that helps Ethiopia and the world understand the country's past, present and future.

## 2. Mission

Connect reliable evidence, national memory, economic intelligence, geography, research and opportunities in one accessible platform—turning complex information into useful knowledge and better decisions.

## 3. Identity

KAKU Ethiopia is:
- Independent, politically neutral and evidence-led.
- Globally accessible and distinctly Ethiopian.
- A national intelligence and knowledge platform, not a government portal, generic news website, generic chatbot or collection of disconnected dashboards.
- Transparent about what is known, what is inferred, what is uncertain and what remains missing.

## 4. Primary audiences and their needs

| Audience | Core need |
|---|---|
| Ethiopian citizens | Understand national and regional developments and make informed decisions |
| Ethiopian diaspora | Stay connected through reliable, contextual knowledge |
| Investors and businesses | Assess sectors, markets, regulations, risks and opportunities |
| Researchers and universities | Discover source material, data, history and connected evidence |
| Media and journalists | Investigate claims, trace origins and compare reporting |
| Government and institutions | Access structured evidence and understand national developments |
| Tourists and international audiences | Understand Ethiopia's regions, history, culture and current context |
| Entrepreneurs | Identify market gaps and test opportunity hypotheses against evidence |

## 5. Seven product pillars

### 5.1 Economic Intelligence
- Historical economic indicators with source, unit, reporting period and revision context.
- Ethiopian primary data from ESS, NBE and relevant ministries, clearly distinguished from international datasets.
- Trade, investment, inflation, exchange-rate and sector analysis.
- Scenario analysis with transparent assumptions and limitations.
- Business and sector exposure analysis grounded in cross-domain evidence.

**Current foundation:** World Bank historical outlook, NBE indicative-rate connector, ESS release discovery and explicitly labelled CPI summary extraction, plus scenario and historical chart work in PRs #27–#30.

**Remaining acceptance work:** Longer harmonized domestic time series, verified PDF/table extraction, additional primary data integrations and stronger sector-level scenario drivers. Never treat the NBE reference rate as a parallel-market quote or a causal inflation measure.

### 5.2 National Memory & Knowledge Graph
- Canonical records for people, places, institutions, projects, events and policies.
- Multilingual aliases and connected entity relationships.
- Version history and traceable source evidence.
- Clear distinction between documented fact, official announcement, reported information, disputed claim and hypothesis.

**Current foundation:** National Memory records and version history, canonical entities, aliases, graph relationships, linked records and corroboration workflows. PR #32 surfaces relationship verification status and direct source links.

**Remaining acceptance work:** Claim-by-claim audit of legacy records, better coverage of source links on every relationship, and broader multilingual alias validation.

### 5.3 Regional Intelligence
- Regional economies, cities, infrastructure, agriculture, education, health and employment.
- Regional profiles and dossiers with geographic context.
- Comparable indicators only when definitions, units and reporting periods are compatible.
- Explicit coverage gaps; no false precision or unsupported regional rankings.

**Current foundation:** Region directory and dossiers, regional coverage analytics and the descriptive side-by-side comparison in PR #30.

**Remaining acceptance work:** Reliable, comparable subnational datasets and systematic verification of regional profiles.

### 5.4 Projects & Infrastructure
- Project location, owner, sector, cost and status where documented.
- Milestones and status history.
- Geographic discovery and evidence-backed monitoring.
- Distinguish proposed, announced, financed, procured, under construction, completed and operational.

**Current foundation:** National project tracker, interactive map, project dossiers and observatory/history services.

**Remaining acceptance work:** Audit every legacy project claim and milestone; require a current, direct source for status changes; never equate an announcement with physical completion.

### 5.5 Opportunity Intelligence
- Evidence-led sector and regional opportunity discovery.
- Market demand, supply, trade, infrastructure, skills, regulation and competition considered together.
- Separate documented evidence, inference, assumptions, risks and verification steps.
- No guaranteed returns, invented market sizes or unsupported confidence scores.

**Current foundation:** Opportunity Radar API, business and trade discovery, RFQ/network capabilities, cross-domain AI research. PR #30 removes unsupported sample leads and only publishes opportunity assessments with traceable HTTPS evidence.

**Remaining acceptance work:** Populate the radar with genuinely sourced assessments, improve market sizing and competition data, and require editorial review before an opportunity is described as verified.

### 5.6 Research & Evidence Centre
- Source registry, publication metadata and evidence classification.
- Multi-source claim comparison and contradiction visibility.
- AI-assisted research that cites original sources.
- Human review for AI-researched material.
- Transparent collection status, freshness and missing evidence.

**Current foundation:** Source registry, autonomous collection queue, corroboration, source-linked AI research and pending editorial review.

**Remaining acceptance work:** Audit archived records for provenance and dates, broaden source coverage and measure source diversity and evidence quality.

### 5.7 Global Access & Intelligence
- English, Amharic and Afaan Oromoo access.
- International indicator comparisons with compatible definitions and source metadata.
- Accessible, mobile-first research and discovery.
- Reusable structured data and, later, professional data/API services.

**Current foundation:** Multilingual AI research, canonical aliases, international benchmarking and the initial localized navigation/homepage entry experience in PR #31.

**Remaining acceptance work:** Terminology-reviewed localization of all domain, account, admin and research surfaces; more languages only when quality can be maintained; current international benchmark synchronization.

## 6. Non-negotiable evidence rules

1. Every quantitative observation must identify its source, unit, reporting period and source URL.
2. Distinguish actual observations, estimates, forecasts, targets, announcements and AI hypotheses.
3. Never invent missing figures, publication dates, citations, project statuses, businesses or opportunities.
4. An official government source is a valid primary source, not independent corroboration.
5. AI research is not human verification. AI-researched stories remain pending review until a human editor approves them.
6. Forecasts are conditional scenarios, not promises, probabilities or official institutional forecasts unless the cited institution explicitly says so.
7. Distinguish nominal from real values, current USD from local currency, fiscal from calendar years, and stocks from flows.
8. Show missing information and uncertainty rather than silently filling gaps.
9. Documentary images must be genuine, relevant and attributed to their source and license. Domain cover images are not proof of an individual project's status.
10. Commercial placement must never influence factual ranking, verification status or AI research conclusions.

## 7. Product and design standards

- Mobile-first, fast and accessible; clear on low-bandwidth connections.
- Deep teal, warm white and restrained Ethiopian gold; avoid red, excessive black, visual clutter and decorative icon overload.
- Search and discovery should be more prominent than dense navigation.
- Use plain language without losing analytical precision.
- Preserve Ethiopian names, local-language scripts and administrative distinctions.
- Every feature must help users understand Ethiopia or make a better-informed decision.
- Explain when a dataset is stale, incomplete, unavailable or not yet integrated.

## 8. Cross-domain intelligence acceptance test

A question such as “Is Ethiopia becoming a better market for food-processing investment?” must not be answered from a single headline or generic AI summary. Where evidence exists, KAKU should connect:
- Agricultural production, seasonality and input supply.
- Imports, exports, trade values and volumes.
- Population, consumption and demand signals.
- Electricity, transport, dry ports and logistics costs.
- Regulation, licensing, FX access and financing.
- Existing businesses, capacity and competition.
- Historical trends, scenario assumptions, risks and missing information.

The answer must cite its sources, distinguish facts from inferences and hypotheses, explain what could change the assessment, and avoid promising profitability.

## 9. Release gates

A feature is not complete merely because its page renders. Before production release:
- TypeScript validation, unit/security tests and production build pass on the final commit.
- API behavior and database-backed workflows are checked.
- Mobile, tablet and desktop browser QA is completed.
- Source links, reporting periods, labels and empty/error states are inspected.
- AI outputs are checked for unsupported claims and citation quality.
- No unapproved database migration, secret change or production release is included.
- All stacked pull requests are reviewed and merged in dependency order.

## 10. Current development sequence

1. Consolidate the existing PR dependency chain and confirm CI/preview status.
2. Complete the historical economic data and scenario experience.
3. Extend regional intelligence and comparable datasets.
4. Strengthen National Memory and Knowledge Graph provenance.
5. Populate Opportunity Intelligence only with source-linked, reviewed assessments.
6. Improve the Research & Evidence Centre and audit legacy records.
7. Expand multilingual and international access beyond the initial entry experience.
8. Conduct full product, data, security, responsive and live-service testing before production release.

**This document is the product compass for future KAKU Ethiopia development. When a proposed feature conflicts with these standards, the standards take precedence over adding more features.**
