import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  MAX_YEARS,
  RECENT_YEARS,
  papersWithinYears,
  randomPapers,
  randomRanks,
  sortVisible,
  withinYears,
} from '../src/order.js';
import { filterPapers, nextShown, PAGE_SIZE, pageSlice, visiblePapers } from '../src/page.js';

const data = JSON.parse(fs.readFileSync(new URL('../public/data/papers.json', import.meta.url), 'utf8'));

test('the saved feed shows the last two years and hides anything older than five', () => {
  const view = visiblePapers(data.papers, { asOf: data.asOf });
  const two = papersWithinYears(data.papers, data.asOf, RECENT_YEARS);
  const five = papersWithinYears(data.papers, data.asOf, MAX_YEARS);
  assert.equal(view.years, RECENT_YEARS);
  assert.equal(view.papers.length, two.length);
  assert.ok(view.papers.length >= 20);
  assert.ok(five.length > two.length);
  assert.ok(five.length < data.papers.length);
  for (const paper of view.papers) {
    assert.equal(withinYears(paper.published, data.asOf, RECENT_YEARS), true);
    assert.equal(withinYears(paper.published, data.asOf, MAX_YEARS), true);
  }

  const first = pageSlice(view.papers, PAGE_SIZE);
  assert.equal(first.length, Math.min(PAGE_SIZE, view.papers.length));
  assert.equal(nextShown(0, view.papers.length), Math.min(PAGE_SIZE, view.papers.length));
  assert.equal(nextShown(PAGE_SIZE, view.papers.length), Math.min(PAGE_SIZE * 2, view.papers.length));
  assert.equal(nextShown(view.papers.length, view.papers.length), view.papers.length);
});

test('filters that leave fewer than 20 papers widen the pool to five years and stop there', () => {
  const asOf = '2026-12-07';
  const papers = [
    ...Array.from({ length: 19 }, (_, index) => ({
      id: `new-${index}`,
      journalId: 'a',
      published: '2026-06-01',
      tags: ['cognition'],
    })),
    ...Array.from({ length: 6 }, (_, index) => ({
      id: `mid-${index}`,
      journalId: 'a',
      published: '2023-03-01',
      tags: ['cognition'],
    })),
    { id: 'classic-1983', journalId: 'a', published: '1983-08-01', tags: ['cognition'] },
    { id: 'other-new', journalId: 'b', published: '2026-01-01', tags: ['emotion'] },
  ];

  const open = visiblePapers(papers, { asOf });
  assert.equal(open.years, RECENT_YEARS);
  assert.equal(open.papers.length, 20);
  assert.ok(open.papers.every((paper) => withinYears(paper.published, asOf, 2)));
  assert.equal(open.papers.some((paper) => paper.id === 'classic-1983'), false);

  const narrow = visiblePapers(papers, { asOf, journalId: 'a' });
  assert.equal(narrow.years, MAX_YEARS);
  assert.equal(narrow.papers.length, 25);
  assert.deepEqual(narrow.papers.map((paper) => paper.id).sort(), [
    ...Array.from({ length: 19 }, (_, index) => `new-${index}`),
    ...Array.from({ length: 6 }, (_, index) => `mid-${index}`),
  ].sort());
  assert.ok(narrow.papers.every((paper) => withinYears(paper.published, asOf, 5)));
  assert.equal(narrow.papers.some((paper) => paper.id === 'classic-1983'), false);

  const empty = visiblePapers(papers, { asOf, journalId: 'a', tag: 'missing' });
  assert.equal(empty.years, MAX_YEARS);
  assert.equal(empty.papers.length, 0);

  const exactly = visiblePapers(
    papers.filter((paper) => paper.id !== 'other-new'),
    { asOf },
  );
  assert.equal(exactly.years, MAX_YEARS);
  assert.equal(exactly.papers.length, 25);

  const ranks = randomRanks(papersWithinYears(papers, asOf, MAX_YEARS), 11);
  const shuffled = randomPapers(papersWithinYears(papers, asOf, MAX_YEARS), 11);
  const orderedNarrow = sortVisible(narrow.papers, { mode: 'random', ranks });
  assert.deepEqual(
    orderedNarrow.map((paper) => paper.id),
    shuffled.filter((paper) => paper.journalId === 'a').map((paper) => paper.id),
  );
  const orderedOpen = sortVisible(open.papers, { mode: 'random', ranks });
  const openIds = new Set(open.papers.map((paper) => paper.id));
  assert.deepEqual(
    orderedOpen.map((paper) => paper.id),
    shuffled.filter((paper) => openIds.has(paper.id)).map((paper) => paper.id),
  );
  const shared = orderedOpen.map((paper) => paper.id);
  assert.deepEqual(
    orderedNarrow.map((paper) => paper.id).filter((id) => shared.includes(id)),
    shared.filter((id) => orderedNarrow.some((paper) => paper.id === id)),
  );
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
