import assert from 'node:assert/strict';
import test from 'node:test';
import { buildEconomicScenarios } from '../src/services/economicOutlook.ts';
import { extractEssCpiReleaseLinks, parseNbeRates } from '../src/services/ethiopiaPrimaryData.ts';
import { hasTraceableEvidence } from '../src/services/opportunityRadar.ts';
import { getProjectEvidenceDateLabel } from '../src/services/projectFreshness.ts';
import { extractEssCpiSummaryMetrics } from '../src/services/ethiopiaPrimaryData.ts';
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



test('economic scenario engine requires enough history and returns ordered bounded paths', async () => {
  assert.deepEqual(buildEconomicScenarios([
    { year: 2020, value: 3 }, { year: 2021, value: 4 },
    { year: 2022, value: 5 }, { year: 2023, value: 6 },
    { year: 2024, value: 7 },
  ]), []);
  const scenarios = buildEconomicScenarios([
    { year: 2018, value: 4 }, { year: 2019, value: 5 },
    { year: 2020, value: 4.5 }, { year: 2021, value: 5.5 },
    { year: 2022, value: 6 }, { year: 2023, value: 6.5 },
    { year: 2024, value: 7 },
  ], 3);
  assert.equal(scenarios.length, 3);
  assert.deepEqual(scenarios.map((row) => row.year), [2025, 2026, 2027]);
  for (const row of scenarios) {
    assert.ok(row.downside < row.baseline);
    assert.ok(row.baseline < row.upside);
  }

  const withReportingGap = buildEconomicScenarios([
    { year: 2019, value: 3 }, { year: 2020, value: 4 },
    { year: 2021, value: 5 }, { year: 2023, value: 6 },
    { year: 2025, value: 7 }, { year: 2026, value: 8 },
  ], 1);
  assert.equal(withReportingGap[0].year, 2027);
  assert.equal(withReportingGap[0].baseline, 8.75);
});


test('economic scenario horizon is bounded to one through five years', () => {
  const history = [
    { year: 2018, value: 4 }, { year: 2019, value: 5 },
    { year: 2020, value: 4.5 }, { year: 2021, value: 5.5 },
    { year: 2022, value: 6 }, { year: 2023, value: 6.5 },
    { year: 2024, value: 7 },
  ];
  assert.equal(buildEconomicScenarios(history, 0).length, 1);
  assert.equal(buildEconomicScenarios(history, -3).length, 1);
  assert.equal(buildEconomicScenarios(history, 3.9).length, 3);
  assert.equal(buildEconomicScenarios(history, 9).length, 5);
});

test('opportunity radar requires at least one valid HTTPS evidence URL', () => {
  assert.equal(hasTraceableEvidence([]), false);
  assert.equal(hasTraceableEvidence(['Regional production increased by 10%.']), false);
  assert.equal(hasTraceableEvidence(['http://example.org/report']), false);
  assert.equal(hasTraceableEvidence(['Official report: https://example.org/report.pdf']), true);
  assert.equal(hasTraceableEvidence(['Broken link: https://']), false);
});

test('project evidence dates are displayed without expiring historical records', () => {
  assert.equal(getProjectEvidenceDateLabel('2023-04-12'), 'Evidence checked 2023-04-12');
  assert.equal(getProjectEvidenceDateLabel('2026-11-29'), 'Evidence checked 2026-11-29');
  assert.equal(getProjectEvidenceDateLabel('not-a-date'), 'Evidence date not recorded');
  assert.equal(getProjectEvidenceDateLabel(null), 'Evidence date not recorded');
});

test('NBE exchange-rate parser validates date, currency code and positive numeric rates', async () => {
  const parsed = parseNbeRates({ data: [
    { date: '2026-11-27', currency: { code: 'USD' }, weighted_average: '150.25', buying: '149.8', selling: '150.7' },
    { date: '2026-11-27', currency: { code: 'EUR' }, weighted_average: 170.5, buying: 169, selling: 172 },
    { date: '2026-11-27', currency: { code: 'bad' }, weighted_average: 4 },
    { date: '2026-11-27', currency: { code: 'GBP' }, weighted_average: 0 },
    { date: '2099-11-27', currency: { code: 'JPY' }, weighted_average: 1 },
  ] });
  assert.equal(parsed?.date, '2026-11-27');
  assert.deepEqual(parsed?.rates.map((rate) => rate.currencyCode), ['EUR', 'USD']);
  assert.equal(parsed?.rates.find((rate) => rate.currencyCode === 'USD')?.weightedAverage, 150.25);
  assert.equal(parseNbeRates({ data: [] }), null);
  assert.equal(parseNbeRates({ invalid: true }), null);
});

test('ESS CPI release discovery only returns same-origin CPI download links', async () => {
  const links = extractEssCpiReleaseLinks(`
    <a href="/wp-content/uploads/2026/11/download/cpi-report.pdf">Consumer Price Index, October 2026</a>
    <a href="https://evil.example/download/cpi.pdf">Consumer Price Index, fake source</a>
    <a href="/download/other.pdf">National accounts report</a>
  `);
  assert.equal(links.length, 1);
  assert.equal(links[0].url, 'https://ess.gov.et/wp-content/uploads/2026/11/download/cpi-report.pdf');
  assert.match(links[0].title, /Consumer Price Index/);
});


test('ESS CPI summary extraction requires explicit metric labels and bounded percentages', () => {
  const metrics = extractEssCpiSummaryMetrics(`
    <p>The year-on-year general inflation rate stood at 18.4%.</p>
    <p>Month-on-month inflation rate increased to 1.7%.</p>
    <p>Food inflation was 22.1%.</p>
    <p>Non-food inflation stood at 13.6%.</p>
    <p>12-month moving average general inflation rate was 17.2%.</p>
    <p>Unrelated GDP growth was 9.2%.</p>
  `);
  assert.deepEqual(metrics, {
    headlineInflationYoy: 18.4,
    inflationMom: 1.7,
    foodInflationYoy: 22.1,
    nonFoodInflationYoy: 13.6,
    twelveMonthAverageInflation: 17.2,
  });
  const unlabelled = extractEssCpiSummaryMetrics('<p>Inflation was 900% and growth was 8%.</p>');
  assert.deepEqual(unlabelled, {
    headlineInflationYoy: null,
    inflationMom: null,
    foodInflationYoy: null,
    nonFoodInflationYoy: null,
    twelveMonthAverageInflation: null,
  });
});
