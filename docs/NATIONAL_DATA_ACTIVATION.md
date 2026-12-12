# KAKU Ethiopia — National Data Activation

## Scope

This release activates the initial evidence-collection register for KAKU's national domains and ensures that AI research requests return a transparent response when the generative provider is unavailable.

## Domain coverage

The domain classifier supports all 12 KAKU areas:

- Discovery
- Tourism
- Economy
- Business & Trade
- Investment
- Education
- Health
- Living & Working
- News & Developments
- Infrastructure
- Government & Policy
- Agriculture & Resources

The final three domains are explicitly represented in the source-classification schema and deterministic fallback classifier. Collected material is still marked UNVERIFIED and requires editorial review.

## Initial source register

The initial register contains source endpoints and connector metadata for:

- World Bank Ethiopia indicators (structured API adapter)
- IMF DataMapper (structured API adapter; forecast/projection labels retained)
- Crossref scholarly metadata (discovery only)
- Wikipedia search API (secondary research leads for Discovery, Tourism and Living & Working only; attribution and cited-source inspection required)
- FAO newsroom RSS
- WHO newsroom RSS
- UN News Africa RSS
- Ethiopia Insight RSS
- Addis Fortune RSS
- AllAfrica Ethiopia RSS
- Ethiopian News Agency (headline/link extraction)
- WTO news RSS
- BBC World News RSS

Registration is idempotent and never overwrites an editor-managed source row. A source being registered does not mean it is currently healthy, that its content has been collected, or that it is approved for republication. The scheduler runs due sources and records connector health and ingestion jobs.

## Editorial and evidence rules

- Collected RSS and HTML items are UNVERIFIED editorial candidates.
- Headlines alone are not treated as evidence for the underlying claim.
- Missing publication dates remain unknown.
- A reporting period is not a publication date.
- Estimates and forecasts retain their classification.
- Source reachability is not evidence that content was extracted.
- Copyright, attribution, licensing and commercial-use restrictions must be reviewed before public reuse. Wikipedia snippets require CC BY-SA attribution and source links. WHO materials in particular may carry non-commercial licence restrictions.
- No external content or AI output is automatically published.

## AI availability behaviour

When Gemini is configured and responds, KAKU uses the normal research synthesis path.

When the Gemini key is missing or the configured models fail, the API returns an evidence-only-fallback response rather than a generic 500. The response:
- identifies the affected domain;
- lists retrieved records and original source links;
- preserves each record's verification status;
- includes matching UNVERIFIED collection records as research leads in the AI workspace only; these remain excluded from public factual pages;
- states that no generative synthesis was completed;
- names institutions to consult for missing information;
- does not fabricate current values or upgrade unverified evidence.

The frontend explicitly labels this mode as an AI-provider fallback. It is a continuity response, not a substitute for a functioning generative provider.

## Deployment boundary

The Editorial Desk, source registry and AI fallback are implemented on the development branch. Do not merge or deploy to production until the staging API build, source collection, AI-provider response and admin review workflow have been tested.


## Migration discipline

Migration generation is a local development step. Generate migrations locally, review the SQL and metadata, and commit the migration artifacts. Routine Render builds must not generate a fresh initial migration from the live schema. Render applies only already-committed migrations when the service's KAKU_APPLY_MIGRATIONS flag is explicitly enabled for an approved release. Do not set KAKU_GENERATE_MIGRATIONS on Render.
