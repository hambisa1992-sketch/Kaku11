# KAKU Autonomous News & Visual Intelligence

## Product intent

KAKU news is a live, evidence-led discovery and research workflow. It must not use hardcoded current-news stories or generate a story from a headline alone. Seed data may describe durable background knowledge, but the News desk is restricted to live-collected records.

## Current source integrations

- FDRE Office of the Prime Minister: `https://pmo.gov.et/news/` — official news, editorials, press releases, statements, articles, speeches and cabinet decisions.
- Government Communication Service: `https://www.gcs.gov.et/en/news/` — federal government communications and official press releases.
- Existing Ethiopian and international RSS/API sources remain in the source registry.

The Prime Minister's Office and Government Communication Service are official sources for what those institutions publish. They are not independent verification of every factual assertion or project outcome. KAKU must preserve that attribution and seek independent reporting or primary data when evaluating contested claims.

## Autonomous workflow

1. Scheduled source collection continues through the existing five-minute in-process scheduler and hourly GitHub Actions fallback. Each source runs only when due.
2. RSS/Atom collection retains publisher headline, original article URL, publisher-provided publication date and usable excerpt. Common subscription/cookie prompts are removed.
3. Public HTML collection discovers official article links. Headline-only items are marked Pending Review and queued for research; AI is not asked to invent article text from the headline.
4. Newly collected stories receive AI-assisted Google Search grounding. The research summary and grounding URLs are stored with model and research timestamps.
5. A background queue processes two additional pending stories per run, no more often than every 15 minutes. This lets the queue progress without a person manually starting each story.
6. Every AI-researched story remains Pending Review. AI research and the presence of citations do not automatically promote a claim to Verified or Corroborated.
7. Original source and supporting source URLs are displayed in the record content. The News domain shows live-collected stories only; static seed briefings are not presented as current news.

## Editorial and evidence rules

- Preserve the original source and all discovered supporting sources.
- Do not infer a publication date from collection time or research time.
- Do not count multiple copies of one press release as independent corroboration.
- Do not treat an official statement as proof that a project is complete or an outcome occurred.
- Keep conflicting evidence visible and label unresolved claims Pending Review or Disputed.
- Do not publish a fabricated quote, source, statistic, image or link.
- AI research is an aid to source discovery and synthesis. It is not an independent journalist, human editor or fact-checker.

## Image provenance

- RSS/Atom publisher image enclosures are captured only when they use HTTPS.
- Public HTML article pages are checked for Open Graph or Twitter image metadata. Only HTTPS images are retained.
- Each displayed story image carries the original publisher attribution and a link to the source story.
- Missing publisher images are shown as missing; KAKU must not substitute AI-generated or unrelated imagery and imply it depicts the story.
- All 12 intelligence domains now have a real, attributed cover photograph (Addis Ababa, coffee, Lalibela, Simien Mountains, Addis Ababa University, Balcha Hospital, the Ethiopian Parliament and GERD as appropriate to each domain). The homepage crossfade uses attributed documentary photographs: Addis Ababa skyline (Simfan34, CC BY-SA 3.0), GERD (PMO Ethiopia, public domain in Ethiopia), Lalibela (Francesco Bandarin / UNESCO, CC BY-SA 3.0 IGO), and Simien Mountains (Barrowbob, CC BY-SA 4.0). Credits link to the original Commons file pages. Reduced-motion preferences disable the animation.
- The homepage's coffee topic card uses a separately attributed Wikimedia Commons photograph (Ninaras, CC BY-SA 4.0).
- The broader topic-image catalogue still needs a licensed image-source pipeline with image-level attribution, rights/license metadata, geographic/topic relevance review and fallback handling before every topic can claim a real photograph.

## Operational controls and limitations

The research queue is designed to process every eligible collected story progressively; collection itself does not wait for a human to manually trigger research. New stories are visible as Pending Review while their research job is queued.

- Grounded research is bounded to two stories inline per RSS source collection, with the remaining eligible records placed in a background queue.
- Background research processes up to two stories per run and is throttled to one run every 15 minutes. This controls model calls but means a large backlog is processed progressively.
- If the AI key is unavailable or web grounding returns no citations, the item remains a discovery record with research incomplete.
- Publisher bot blocks, robots rules, terms, rate limits and access restrictions must be respected. Do not bypass paywalls or access controls.
- Monitor ingestion job failures, source health, queue age, research failures, citation coverage and image coverage. A successful scheduler run is not proof of complete national coverage.

## Release acceptance

- No hardcoded item appears in the News desk as a current story.
- PMO and GCS official news are collected with their correct canonical domains and original story URLs.
- Every AI research summary carries the original source, supporting source links, research timestamp and Pending Review status.
- Headline-only records are queued for web research; if research fails they remain explicitly incomplete.
- No research timestamp is displayed as a publisher publication date.
- Publisher images include attribution and source links; non-HTTPS images are rejected.
- Homepage animation respects reduced-motion preferences and remains usable on mobile.
- Topic imagery must not be labelled real, editorial or verified unless source, rights and image relevance are recorded.
