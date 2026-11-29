import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assessPublicationDate,
  extractRssItems,
  normalizeFeedExcerpt,
  normalizeCrossrefDateParts,
  normalizePublicationDate,
} from '../src/services/collector.ts';

test('missing or malformed publisher dates remain unknown rather than becoming collection time', () => {
  assert.equal(normalizePublicationDate(null), null);
  assert.equal(normalizePublicationDate(undefined), null);
  assert.equal(normalizePublicationDate('not-a-date'), null);
  assert.equal(normalizePublicationDate('2026-11-25T08:00:00Z'), '2026-11-25');
});

test('future and invalid publisher publication dates are flagged for review without deleting the date', () => {
  const now = new Date('2026-11-29T12:00:00Z');
  assert.deepEqual(assessPublicationDate('2026-11-28', now), { date: '2026-11-28', status: 'publisher_provided' });
  assert.deepEqual(assessPublicationDate('2027-06-30', now), { date: '2027-06-30', status: 'future_date_review' });
  assert.deepEqual(assessPublicationDate('not-a-date', now), { date: null, status: 'invalid_date_review' });
  assert.deepEqual(assessPublicationDate(null, now), { date: null, status: 'missing' });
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
