import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { bucketOf, orderPapers } from '../src/order.js';
import { filterPapers, nextShown, PAGE_SIZE, pageSlice } from '../src/page.js';

const data = JSON.parse(fs.readFileSync(new URL('../public/data/papers.json', import.meta.url), 'utf8'));

test('a filter restarts the page and keeps year, recent, then classic order', () => {
  const journalId = data.papers[0].journalId;
  const byJournal = filterPapers(data.papers, { journalId });
  assert.ok(byJournal.length >= 8);
  assert.ok(byJournal.every((paper) => paper.journalId === journalId));

  const tag = data.papers.find((paper) => (paper.tags || []).length)?.tags[0];
  const byTag = filterPapers(data.papers, { tag });
  assert.ok(byTag.length > 0);
  assert.ok(byTag.every((paper) => paper.tags.includes(tag)));

  const ordered = orderPapers(byTag, { asOf: data.asOf, seed: data.shuffleSeed });
  const buckets = ordered.ordered.map((paper) => bucketOf(paper.published, data.asOf));
  assert.match(buckets.join(','), /^(?:year(?:,year)*)?(?:,)?(?:recent(?:,recent)*)?(?:,)?(?:classic(?:,classic)*)?$/);
  const compact = buckets.filter((bucket, index) => index === 0 || bucket !== buckets[index - 1]);
  assert.ok(compact.length >= 1);
  const rank = { year: 0, recent: 1, classic: 2 };
  for (let i = 1; i < compact.length; i += 1) {
    assert.ok(rank[compact[i]] > rank[compact[i - 1]]);
  }

  const first = pageSlice(ordered.ordered, PAGE_SIZE);
  assert.equal(first.length, Math.min(PAGE_SIZE, ordered.ordered.length));
  assert.equal(nextShown(0, ordered.ordered.length), Math.min(PAGE_SIZE, ordered.ordered.length));
  assert.equal(nextShown(PAGE_SIZE, ordered.ordered.length), Math.min(PAGE_SIZE * 2, ordered.ordered.length));
  assert.equal(nextShown(ordered.ordered.length, ordered.ordered.length), ordered.ordered.length);
});

test('old date filter fields are ignored', () => {
  const all = filterPapers(data.papers, {});
  const dated = filterPapers(data.papers, {
    range: 'week',
    year: '1990',
    month: '1',
    asOf: data.asOf,
  });
  assert.equal(dated.length, all.length);
  assert.equal(dated[0]?.slug, all[0]?.slug);
  assert.equal(dated.at(-1)?.slug, all.at(-1)?.slug);
});
