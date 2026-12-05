import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bucketCutoffs,
  bucketOf,
  interestWeight,
  mulberry32,
  orderPapers,
  weightedShuffle,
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
