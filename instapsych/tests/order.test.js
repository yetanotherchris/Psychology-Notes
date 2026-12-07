import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bucketCutoffs,
  bucketOf,
  feedSort,
  interestWeight,
  latestPapers,
  mulberry32,
  orderPapers,
  randomPapers,
  randomRanks,
  sortVisible,
  weightedShuffle,
  withinYears,
} from '../src/order.js';

const AS_OF = '2026-12-05';

test('cutoffs split the last year, the previous four, and everything older', () => {
  const cutoffs = bucketCutoffs(AS_OF);
  assert.deepEqual(cutoffs, {
    asOf: '2026-12-05',
    yearFrom: '2025-12-05',
    recentFrom: '2021-12-05',
    recentTo: '2025-12-04',
    classicTo: '2021-12-04',
  });
  assert.equal(bucketOf('2026-11-01', AS_OF), 'year');
  assert.equal(bucketOf('2025-12-05', AS_OF), 'year');
  assert.equal(bucketOf('2025-12-04', AS_OF), 'recent');
  assert.equal(bucketOf('2021-12-05', AS_OF), 'recent');
  assert.equal(bucketOf('2021-12-04', AS_OF), 'classic');
  assert.equal(bucketOf('2011-01-15', AS_OF), 'classic');
  assert.equal(withinYears('2024-12-05', AS_OF, 2), true);
  assert.equal(withinYears('2024-12-04', AS_OF, 2), false);
  assert.equal(withinYears('2021-12-05', AS_OF, 5), true);
  assert.equal(withinYears('2021-12-04', AS_OF, 5), false);
  assert.equal(withinYears('1983-08-01', AS_OF, 5), false);
});

test('recent papers stay newest-first and ahead of older papers', () => {
  const papers = [
    { id: 'old-famous', published: '2014-03-01', citedByCount: 9000 },
    { id: 'mid-new', published: '2024-08-01', citedByCount: 2 },
    { id: 'year-old', published: '2026-01-02', citedByCount: 0 },
    { id: 'mid-old', published: '2022-02-02', citedByCount: 80 },
    { id: 'year-new', published: '2026-11-20', citedByCount: 1 },
    { id: 'classic-quiet', published: '2008-05-05', citedByCount: 4 },
  ];
  const ordered = orderPapers(papers, { asOf: AS_OF, seed: 7 });
  assert.deepEqual(ordered.year.map((paper) => paper.id), ['year-new', 'year-old']);
  assert.deepEqual(ordered.recent.map((paper) => paper.id), ['mid-new', 'mid-old']);
  assert.deepEqual(ordered.ordered.map((paper) => paper.id).slice(0, 4), [
    'year-new',
    'year-old',
    'mid-new',
    'mid-old',
  ]);
  assert.deepEqual(
    ordered.classic.map((paper) => paper.id).sort(),
    ['classic-quiet', 'old-famous'],
  );
});

test('filtering then ordering matches ordering a filtered list', () => {
  const papers = [
    { id: 'a1', journalId: 'a', published: '2026-10-01', citedByCount: 1 },
    { id: 'b1', journalId: 'b', published: '2026-09-01', citedByCount: 3 },
    { id: 'a2', journalId: 'a', published: '2023-01-01', citedByCount: 8 },
    { id: 'b2', journalId: 'b', published: '2010-01-01', citedByCount: 100 },
  ];
  const filteredFirst = orderPapers(
    papers.filter((paper) => paper.journalId === 'a'),
    { asOf: AS_OF, seed: 3 },
  );
  const orderedFirst = orderPapers(papers, { asOf: AS_OF, seed: 3 }).ordered.filter(
    (paper) => paper.journalId === 'a',
  );
  assert.deepEqual(
    filteredFirst.ordered.map((paper) => paper.id),
    orderedFirst.map((paper) => paper.id),
  );
});

test('citation weight rises with citations and the shuffle is not a pure sort', () => {
  assert.ok(interestWeight(5000) > interestWeight(100));
  assert.ok(interestWeight(100) > interestWeight(0));
  const papers = [5000, 800, 120, 20, 3].map((citedByCount) => ({
    id: `c${citedByCount}`,
    citedByCount,
  }));
  const first = weightedShuffle(papers, mulberry32(11)).map((paper) => paper.id);
  const again = weightedShuffle(papers, mulberry32(11)).map((paper) => paper.id);
  assert.deepEqual(first, again);

  let strict = 0;
  const rankSum = Object.fromEntries(papers.map((paper) => [paper.id, 0]));
  const seeds = 300;
  for (let seed = 1; seed <= seeds; seed += 1) {
    const order = weightedShuffle(papers, mulberry32(seed));
    order.forEach((paper, index) => {
      rankSum[paper.id] += index;
    });
    const cites = order.map((paper) => paper.citedByCount);
    const sorted = cites.slice().sort((a, b) => b - a);
    if (cites.every((count, index) => count === sorted[index])) strict += 1;
  }
  assert.ok(rankSum.c5000 < rankSum.c800);
  assert.ok(rankSum.c800 < rankSum.c120);
  assert.ok(rankSum.c120 < rankSum.c3);
  assert.ok(strict < seeds * 0.5, `strict sorts ${strict}/${seeds}`);
});

const MIXED = [
  { id: 'old-famous', published: '2014-03-01', citedByCount: 9000, journalId: 'a' },
  { id: 'mid-new', published: '2024-08-01', citedByCount: 2, journalId: 'b' },
  { id: 'year-old', published: '2026-01-02', citedByCount: 0, journalId: 'a' },
  { id: 'same-b', published: '2024-08-01', citedByCount: 50, journalId: 'a' },
  { id: 'year-new', published: '2026-11-20', citedByCount: 1, journalId: 'b' },
  { id: 'classic-newer', published: '2018-05-05', citedByCount: 1, journalId: 'a' },
  { id: 'classic-quiet', published: '2008-05-05', citedByCount: 4, journalId: 'b' },
];

test('latest order is newest-first across every paper', () => {
  assert.equal(feedSort(undefined), 'random');
  assert.equal(feedSort(''), 'random');
  assert.equal(feedSort('random'), 'random');
  assert.equal(feedSort('nope'), 'random');
  assert.equal(feedSort('latest'), 'latest');

  const latest = latestPapers(MIXED);
  assert.deepEqual(latest.map((paper) => paper.id), [
    'year-new',
    'year-old',
    'mid-new',
    'same-b',
    'classic-newer',
    'old-famous',
    'classic-quiet',
  ]);
  for (let i = 1; i < latest.length; i += 1) {
    const previous = latest[i - 1];
    const next = latest[i];
    const byDate = String(previous.published).localeCompare(String(next.published));
    assert.ok(byDate > 0 || (byDate === 0 && previous.id <= next.id));
  }
  const filtered = sortVisible(
    MIXED.filter((paper) => paper.journalId === 'a'),
    { mode: 'latest' },
  );
  assert.deepEqual(
    filtered.map((paper) => paper.id),
    latest.filter((paper) => paper.journalId === 'a').map((paper) => paper.id),
  );
});

test('random order contains each paper once and keeps that order when filtered', () => {
  const once = randomPapers(MIXED, 7);
  assert.equal(once.length, MIXED.length);
  assert.deepEqual(
    once.map((paper) => paper.id).sort(),
    MIXED.map((paper) => paper.id).sort(),
  );
  assert.deepEqual(randomPapers(MIXED, 7).map((paper) => paper.id), once.map((paper) => paper.id));

  let moved = false;
  const latestIds = latestPapers(MIXED).map((paper) => paper.id).join();
  for (let seed = 1; seed <= 40; seed += 1) {
    const ids = randomPapers(MIXED, seed).map((paper) => paper.id);
    assert.equal(ids.length, new Set(ids).size);
    if (ids.join() !== latestIds) moved = true;
  }
  assert.equal(moved, true);

  const ranks = randomRanks(MIXED, 7);
  const filtered = sortVisible(
    MIXED.filter((paper) => paper.journalId === 'a'),
    { mode: 'random', ranks },
  );
  assert.deepEqual(
    filtered.map((paper) => paper.id),
    once.filter((paper) => paper.journalId === 'a').map((paper) => paper.id),
  );
  assert.deepEqual(
    sortVisible(MIXED, { mode: 'random', ranks }).map((paper) => paper.id),
    once.map((paper) => paper.id),
  );
});
