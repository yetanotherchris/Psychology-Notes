import assert from 'node:assert/strict';
import test from 'node:test';
import { dateFacets, matchesDate } from '../src/date.js';
import { filterPapers } from '../src/page.js';

const papers = [
  {
    published: '2026-12-03',
    journalId: 'jpsp',
    tags: ['social'],
    headline: 'Social and emotional loneliness follow a similar course',
    title: 'Loneliness facets',
    abstract: 'Two national panels measured loneliness.',
    journal: 'JPSP',
    quickPoints: ['Loneliness stays level'],
    plainSummary: 'Both facets stay level.',
    bullets: ['Two panels'],
  },
  {
    published: '2026-03-02',
    journalId: 'jpsp',
    tags: ['emotion'],
    headline: 'Mood shifts overnight',
    title: 'Sleep and mood',
    abstract: 'A diary study.',
    journal: 'JPSP',
    quickPoints: ['Sleep predicts mood'],
    plainSummary: 'Harder nights sour the next day.',
    bullets: ['Diary'],
  },
  {
    published: '2024-11-01',
    journalId: 'psych-review',
    tags: ['cognition'],
    headline: 'A theory of attention',
    title: 'Attention',
    abstract: 'A commentary.',
    journal: 'Psychological Review',
    quickPoints: ['Attention is limited'],
    plainSummary: 'The commentary sets a limit.',
    bullets: ['Theory'],
  },
];

test('quick ranges and year months filter by publication date', () => {
  const asOf = '2026-12-05';
  assert.equal(matchesDate({ published: '2026-12-05' }, { range: 'week', asOf }), true);
  assert.equal(matchesDate({ published: '2026-11-29' }, { range: 'week', asOf }), true);
  assert.equal(matchesDate({ published: '2026-11-28' }, { range: 'week', asOf }), false);
  assert.equal(matchesDate({ published: '2026-11-05' }, { range: 'month', asOf }), true);
  assert.equal(matchesDate({ published: '2025-12-05' }, { range: 'year', asOf }), true);
  assert.equal(matchesDate({ published: '2025-12-04' }, { range: 'year', asOf }), false);

  assert.equal(filterPapers(papers, { year: '2026', asOf }).length, 2);
  assert.equal(filterPapers(papers, { year: '2026', month: '12', asOf }).length, 1);
  assert.equal(filterPapers(papers, { range: 'week', asOf }).length, 1);
  assert.equal(filterPapers(papers, { query: 'loneliness', year: '2026', month: '12', asOf }).length, 1);
  assert.equal(filterPapers(papers, { query: 'loneliness', journalId: 'psych-review', asOf }).length, 0);

  const facets = dateFacets(filterPapers(papers, { journalId: 'jpsp', asOf }), asOf);
  assert.deepEqual(facets.years.map((item) => item.year), [2026]);
  assert.equal(facets.years[0].count, 2);
  assert.deepEqual(facets.years[0].months.map((item) => item.label), ['Dec', 'Mar']);
  assert.equal(facets.ranges.week, 1);
});
