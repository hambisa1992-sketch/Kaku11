# KAKU Ethiopia — Nationwide Tourism Data Programme

## Objective

Build an evidence-led visitor discovery and services catalogue for every Ethiopian region and chartered city, covering major cities, secondary towns, rural settlements, kebeles, villages, protected landscapes and locally managed tourism places. This is a collection programme, not a claim that every locality is already surveyed.

## Coverage hierarchy

Keep these entities distinct and link them with stable identifiers:

1. Country
2. Regional state or chartered city
3. Zone / equivalent administrative area
4. Woreda / city sub-administration
5. Town, settlement, kebele or village
6. Destination / attraction / trail / cultural landscape
7. Visitor-service provider and its service coverage area

A rural attraction must be located in its actual rural administrative area. Do not assign it to the nearest city as if it were inside the city.

## Destination catalogue

Collect both major and small places: UNESCO and nationally protected heritage, historic towns, archaeological sites, museums, religious heritage where public access is appropriate, cultural landscapes, community tourism, markets and crafts, mountains, parks, forests, lakes, rivers, waterfalls, caves, springs, hot springs, viewpoints, trails, birding areas and agro-tourism experiences.

Each destination record should support:
- canonical name, local-language names and aliases;
- settlement classification (`urban`, `rural` or `mixed`) based on the actual place represented, not merely its nearest city;
- destination type and description;
- region, zone, woreda, town/kebele/village and nearby settlement;
- latitude/longitude, coordinate precision and coordinate source;
- access legs from a transport hub and last-mile access mode;
- road distance and travel-time estimates only when produced by a named routing provider, with route date and method;
- walking, boat, public transport, private vehicle or guided access where evidenced;
- seasonal and weather considerations;
- cultural protocols, community consent and photography guidance where relevant;
- visitor facilities, accessibility, permits and fees only with dated sources;
- nearby destinations and connected travel circuits;
- documentary image rights, photographer/owner, caption and source;
- source records, evidence status, reviewer, checked date and status history.

## City, town and rural visitor-service directory

Link providers to the locality and service area they actually cover. Support a meeting point, pickup area, route or service radius where a street address does not exist.

Service categories:
- transport: public bus, taxi, bajaj/three-wheeler, car hire, airport transfer, intercity coach, rail where available, boat, horse/pack animal where locally relevant, and last-mile transfers;
- accommodation: hotels, guesthouses, lodges, campsites, community homestays and other locally operated stays;
- guides and operators: local guides, licensed guides where licensing evidence exists, specialist guides, community tourism associations and tour operators;
- visitor support: tourism offices, information desks, park offices, visitor centres, relevant emergency contacts and access/permit offices;
- optional visitor essentials: food services, fuel, cash/ATM availability, connectivity and health facilities, each with source and last-checked date.

Provider fields:
- name, category, service description and languages;
- locality, address or meeting point, service coverage area and map coordinates;
- phone, website, booking/enquiry URL and contact permission;
- price/rate note and currency, valid-from/checked date;
- opening/operating hours and checked date;
- credentials/licence issuer, identifier and expiry only where evidence is available;
- source name, source URL, evidence status, verification status and last checked;
- community ownership/operation only when supported and shared with consent.

A listing is not an endorsement. Never fabricate providers, phone numbers, prices, availability, credentials, opening hours or booking links. Label provider states precisely: source-listed, contact-checked, credential-checked, community-confirmed, unverified or inactive/closed (only with evidence).

## Route and distance rules

- Default origin may be Addis Ababa, but users must be able to change the origin to an airport, city, town or current trip stop.
- Show straight-line distance, road distance and travel time as separate measures.
- Road distance/time must come from a named routing source or an explicitly sourced itinerary; store route profile, retrieval/check date and caveats.
- Never convert straight-line distance into a road-distance claim.
- Model multi-leg journeys: arrival hub → town/area → last-mile route → attraction.
- Show route provider and route date; warn that road conditions, seasonal closures and security can change.
- If a route cannot be verified, show directions link or “route data not recorded”, not a guessed number.

## Destination photography and rights

- Every published physical destination must have at least one destination-matched documentary photograph; two distinct views are preferred.
- A profile without a reusable, suitable image remains visibly photo-needed and must not borrow an unrelated image from the same region.
- Record caption, alt text, photographer or rights holder, original file/source page, exact licence or written permission, licence URL, and date checked.
- Verify commercial reuse rights before KAKU uses an image in partner marketing, paid itinerary packages or advertising. A Creative Commons licence is not a blanket endorsement.
- Partner-contributed imagery requires written commercial-use permission and is labelled as contributed or promotional content; it is not independent evidence of a destination claim.
- Do not use AI-generated images, generic stock imagery, or an image of a different site as documentary proof.

## Evidence and safety

Prioritize UNESCO and other recognized heritage/protected-area authorities for designation; federal and regional tourism bureaus, city/woreda administrations and park authorities for local visitor information; transport operators for schedules; and provider-owned channels for current contacts/prices. Cross-check claims where feasible.

Official regional sources are valuable primary sources, but do not constitute independent corroboration. Preserve publisher, publication date, effective/reporting period, URL, retrieval date and original wording. Separate verified fact, source-reported claim, estimate, forecast, disputed claim and AI-discovered lead. AI discovery never equals human verification.

Travel advisories must be dated, geographically specific and attributed to the issuing authority. Do not label an entire region safe or unsafe based on one notice. Do not publish sensitive community or sacred-site coordinates where disclosure could cause harm.

## Coverage workflow

1. Build and validate the administrative gazetteer and locality hierarchy.
2. Collect regional, zonal, woreda and city tourism-office source directories.
3. Import candidate attractions with source references; deduplicate names and aliases.
4. Geolocate candidates and record coordinate precision/source.
5. Collect transport, accommodation, guide and visitor-support providers at the correct locality level.
6. Verify contacts and credentials with the provider or competent authority; record consent for public contact details.
7. Validate routes, last-mile access and seasonal limitations.
8. Human-review records before publishing as verified.
9. Track gaps by region, zone, woreda and locality; publish coverage indicators without implying completeness.
10. Recheck volatile fields (contacts, prices, opening hours, routes, advisories) on a field-specific schedule; never delete historical records solely because they are old.

## Initial source leads (not automatic verification)

- South Ethiopia Tourism Bureau: https://setourismbureau.gov.et/
- Central Ethiopia Region Culture and Tourism Bureau: https://www.cerboct.gov.et/
- East Hararghe Zone Culture & Tourism Office: https://ehzculture.gov.et/
- Oromia Tourism Commission: https://oromiatourismcommission.et/destinations/
- Southwest Ethiopia Peoples Regional State Government Communication Affairs Bureau: https://southwestcommunications.gov.et/
- Ethiopian Wildlife Conservation Authority: https://ewca.gov.et/
- Visit Ethiopia · Kafa Biosphere Reserve: https://www.visitethiopia.et/space/kafa-biosphere-reserve
- Visit Ethiopia · Blue Nile Falls and Gorge: https://www.visitethiopia.et/space/the-blue-nile-falls
- Visit Ethiopia · Melka Kunture and Balchit: https://www.visitethiopia.et/space/melka-kunture-and-balchit
- Bahir Dar City Culture, Tourism and Sport: https://visitbahirdartourism.et/
- UNIDO Ethiopia agro-tourism report: https://www.unido.org/sites/default/files/files/2024-11/Agro-tourism-ETH-FINAL-compressed.pdf
- UNESCO World Heritage Centre: https://whc.unesco.org/en/statesparties/et

These are source-discovery starting points. Check each page's current status, date and authority before using individual facts.

## Release acceptance criteria

- Existing KAKU homepage, global search, navigation and other domains remain intact.
- Destination and provider data are linked to administrative localities and map coordinates with provenance.
- Search works across region, zone, woreda, city/town, kebele/village, aliases, attraction type and service type.
- Rural localities and community-operated providers are first-class records, not forced into city-only fields.
- Unknown values are explicitly marked unknown; no fabricated distances, prices, contacts, services or safety claims.
- Historical records remain discoverable with their historical dates and status history.
- Public pages distinguish catalogue coverage from verified coverage.
- Automated tests cover locality hierarchy, coordinate precision, route-distance types, provider verification states, stale volatile fields, missing evidence and source-date handling.
- Production release requires successful CI, data-quality review, responsive/mobile testing, accessibility review and explicit approval.

## Implemented destination intake and editorial queue

The Tourism Explorer includes a public **Suggest a destination** form backed by `POST /api/tourism/intake`. The intake record captures the proposed destination name and type, region, zone, woreda, locality, kebele, village, settlement type, optional coordinates and coordinate-source URL, summary, source publisher, original source URL, source publication date when known, evidence notes and submitter contact.

Controls:
- A public source URL and publisher name are required. URLs must pass the server's safe HTTP/HTTPS validation.
- Coordinates are optional, but latitude and longitude must be supplied together and within valid geographic ranges. A coordinate-source URL can be attached.
- Names and regions are normalized for duplicate-candidate matching. A possible duplicate is flagged for human review; it is not automatically merged or rejected.
- Public intake is rate-limited and every new record begins as `pending_review`.
- Authorized administrators and editors can inspect the queue at `GET /api/admin/tourism/intake` and record a review decision at `PATCH /api/admin/tourism/intake/:id/review`.
- Review states are `needs_more_evidence`, `possible_duplicate`, `approved_for_editorial_import` and `rejected`. Approval is explicitly **not publication**; a separate editorial import must still create or update the public destination profile with provenance.
- Reviewer identity, notes and review time are retained. The queue is separate from public destination profiles, so unreviewed submissions cannot appear in the public catalogue.

This intake is a human-contribution channel, not yet an automated source collector. Automated connectors, regional source coverage, claim-level evidence records, photo-rights review and a full editorial dashboard remain subsequent work.

