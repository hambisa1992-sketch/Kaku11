import assert from 'node:assert/strict';
import test from 'node:test';
import { buildTrendScenarios, cleanAnnualObservations } from '../src/services/internationalBenchmark.ts';
import {
  extractRssItems,
  extractPublisherPublicationDate,
  normalizeFeedExcerpt,
  normalizeHeadlineTitle,
  normalizeCrossrefDateParts,
  normalizePublicationDate,
} from '../src/services/collector.ts';

test('missing or malformed publisher dates remain unknown rather than becoming collection time', () => {
  assert.equal(normalizePublicationDate(null), null);
  assert.equal(normalizePublicationDate(undefined), null);
  assert.equal(normalizePublicationDate('not-a-date'), null);
  assert.equal(normalizePublicationDate('2026-11-25T08:00:00Z'), '2026-11-25');
});

test('Crossref publication date uses publication metadata, not metadata deposit date', () => {
  assert.equal(normalizeCrossrefDateParts([[2024, 3, 9]]), '2024-03-09');
  assert.equal(normalizeCrossrefDateParts([[2024, 3]]), '2024-03-01');
  assert.equal(normalizeCrossrefDateParts([[2024]]), '2024-01-01');
  assert.equal(normalizeCrossrefDateParts([[2024, 2, 30]]), null);
  assert.equal(normalizeCrossrefDateParts(undefined), null);
});

test('RSS and Atom entries without publication dates keep pubDate null', () => {
  const rss = `<rss version="2.0"><channel><item>
    <title>Undated Ethiopia headline</title>
    <link>https://example.org/ethiopia-story</link>
  </item></channel></rss>`;
  const atom = `<feed xmlns="http://www.w3.org/2005/Atom"><entry>
    <title>Undated Atom headline</title>
    <link href="https://example.org/atom-story" />
  </entry></feed>`;
  assert.equal(extractRssItems(rss)[0]?.pubDate, null);
  assert.equal(extractRssItems(atom)[0]?.pubDate, null);

  const atomUpdatedOnly = '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Updated only</title><link href="https://example.org/updated"/><updated>2026-11-29T10:00:00Z</updated></entry></feed>';
  assert.equal(extractRssItems(atomUpdatedOnly)[0]?.pubDate, null);
});

test('publisher access prompts are not retained as article evidence', () => {
  assert.equal(normalizeFeedExcerpt('Subscribe now to continue reading this article.'), '');
  assert.equal(normalizeFeedExcerpt('Sign in to read the full report.'), '');
  assert.equal(normalizeFeedExcerpt('Accept all cookies to continue.'), '');
  assert.equal(normalizeFeedExcerpt('Ethiopia exports increased during the reporting period.'), 'Ethiopia exports increased during the reporting period.');
});

test('RSS headline remains discoverable when its description is only a paywall prompt', () => {
  const rss = `<rss version="2.0"><channel><item>
    <title>Ethiopia trade update</title>
    <link>https://example.org/trade-update</link>
    <description>Subscribe now to continue reading this article.</description>
  </item></channel></rss>`;
  const item = extractRssItems(rss)[0];
  assert.equal(item?.title, 'Ethiopia trade update');
  assert.equal(item?.excerpt, '');
});

test('RSS publisher image enclosures retain only HTTPS image URLs', () => {
  const rss = `<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><item>
    <title>Ethiopia project update</title>
    <link>https://publisher.example/project-update</link>
    <description>Project update excerpt.</description>
    <media:content url="https://cdn.publisher.example/project.jpg" medium="image" />
  </item></channel></rss>`;
  const item = extractRssItems(rss)[0];
  assert.equal(item?.imageUrl, 'https://cdn.publisher.example/project.jpg');
});

test('publisher headlines remove duplicated card text and publication prefixes', () => {
  assert.equal(
    normalizeHeadlineTitle('Publication Livelihoods as a Stabilisation Instrument Together, local authorities and UNDP'),
    'Livelihoods as a Stabilisation Instrument Together, local authorities and UNDP'
  );
  assert.equal(
    normalizeHeadlineTitle('Ethiopia-South Africa Deepen Academic TiesEthiopia-South Africa Deepen Academic Ties'),
    'Ethiopia-South Africa Deepen Academic Ties'
  );
  assert.equal(
    normalizeHeadlineTitle('Ethiopia-South Africa Deepen Academic TiesEthiopia-South Africa Deepen Academic Ties as UNISA marks anniversary'),
    'Ethiopia-South Africa Deepen Academic Ties'
  );
});

test('future publication dates are rejected rather than presented as published facts', () => {
  assert.equal(normalizeCrossrefDateParts([[2099, 1, 1]]), null);
});

test('publisher publication metadata is extracted without substituting page update dates', () => {
  assert.equal(
    extractPublisherPublicationDate('<meta property="article:published_time" content="2026-11-20T08:00:00Z"><meta property="article:modified_time" content="2026-11-29T08:00:00Z">'),
    '2026-11-20'
  );
  assert.equal(
    extractPublisherPublicationDate('<meta property="article:modified_time" content="2026-11-29T08:00:00Z"><time datetime="2099-01-01">Future</time>'),
    null
  );
});

test('invalid or future RSS publication dates remain unknown', () => {
  assert.equal(normalizePublicationDate('2099-01-01'), null);
  assert.equal(normalizePublicationDate('not a date'), null);
});


test('economic history accepts only finite, dated annual observations and sorts them', () => {
  const rows = cleanAnnualObservations([
    { date: '2021', value: 6.0 },
    { date: '2020', value: 4.0 },
    { date: '2022', value: null },
    { date: 'not-a-year', value: 3.0 },
    { date: '2023', value: Number.NaN },
    { date: '2099', value: 8.0 },
  ]);
  assert.deepEqual(rows, [{ year: 2020, value: 4 }, { year: 2021, value: 6 }]);
});

test('economic outlook requires five observations and produces transparent scenarios', () => {
  assert.equal(buildTrendScenarios([
    { year: 2020, value: 2 }, { year: 2021, value: 3 },
    { year: 2022, value: 4 }, { year: 2023, value: 5 },
  ]), null);

  const scenarios = buildTrendScenarios([
    { year: 2019, value: 3 }, { year: 2020, value: 4 },
    { year: 2021, value: 5 }, { year: 2022, value: 6 },
    { year: 2023, value: 7 },
  ]);
  assert.ok(scenarios);
  assert.equal(scenarios.forecastYear, 2024);
  assert.equal(scenarios.latest.value, 7);
  assert.equal(scenarios.baseline, 8);
  assert.ok(scenarios.downside < scenarios.baseline);
  assert.ok(scenarios.upside > scenarios.baseline);
  assert.equal(scenarios.observationsUsed, 5);
});
