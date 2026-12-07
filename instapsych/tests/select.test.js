import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { addDays, bucketCutoffs, formatDay, utcDay } from '../src/order.js';
import { dateSlices, openAlexFilters, selectSpread, windowPlans } from '../src/select.js';

const AS_OF = '2026-12-05';

function monthly(fromYear, toYear) {
  const papers = [];
  for (let year = fromYear; year <= toYear; year += 1) {
    for (let month = 1; month <= 12; month += 1) {
      papers.push({
        id: `W${year}${String(month).padStart(2, '0')}`,
        published: `${year}-${String(month).padStart(2, '0')}-01`,
      });
    }
  }
  return papers;
}

test('date slices cover the range once, with no gaps', () => {
  const slices = dateSlices('2025-12-05', '2026-12-05', 6);
  assert.equal(slices.length, 6);
  assert.equal(slices[0].from, '2025-12-05');
  assert.equal(slices.at(-1).to, '2026-12-05');
  for (let index = 1; index < slices.length; index += 1) {
    assert.equal(slices[index].from, formatDay(addDays(utcDay(slices[index - 1].to), 1)));
    assert.ok(slices[index].from <= slices[index].to);
  }
});

test('a one-to-five-year window is not filled from its newest days alone', () => {
  const papers = [
    ...monthly(2022, 2025),
    ...Array.from({ length: 14 }, (_, index) => ({ id: `edge${index}`, published: '2025-12-01' })),
  ];
  const kept = selectSpread(papers, 6, '2021-12-05', '2025-12-04');
  assert.equal(kept.length, 6);
  const years = new Set(kept.map((paper) => paper.published.slice(0, 4)));
  assert.ok(years.has('2022'), [...years].join(','));
  assert.ok(years.has('2023'), [...years].join(','));
  assert.ok(years.has('2024'), [...years].join(','));
  assert.ok(kept.filter((paper) => paper.published >= '2025-10-07').length <= 2);
  assert.ok(kept.some((paper) => paper.published < '2024-01-01'));
});

test('the last year keeps papers from the earlier months, not only the latest issue', () => {
  const papers = [
    ...monthly(2025, 2026).filter((paper) => paper.published >= '2025-12-05' && paper.published <= '2026-12-05'),
    ...Array.from({ length: 14 }, (_, index) => ({ id: `new${index}`, published: '2026-12-03' })),
  ];
  const kept = selectSpread(papers, 6, '2025-12-05', '2026-12-05', { openEnd: true });
  assert.equal(kept.length, 6);
  assert.ok(kept.some((paper) => paper.published < '2026-06-01'), kept.map((paper) => paper.published).join(','));
  assert.ok(kept.filter((paper) => paper.published >= '2026-10-01').length <= 2);
});

test('empty slices are filled from papers that do exist, and the cap holds', () => {
  const papers = [
    { id: 'a', published: '2026-12-01' },
    { id: 'b', published: '2026-12-02' },
    { id: 'c', published: '2026-12-03' },
  ];
  const kept = selectSpread(papers, 6, '2025-12-05', '2026-12-05');
  assert.equal(kept.length, 3);
  assert.deepEqual(kept.map((paper) => paper.id), ['c', 'b', 'a']);
});

test('papers outside the window are dropped, and a later date joins an open end', () => {
  const papers = [
    { id: 'old', published: '2021-12-04' },
    { id: 'in', published: '2024-06-01' },
    { id: 'after', published: '2026-12-20' },
  ];
  const closed = selectSpread(papers, 2, '2021-12-05', '2025-12-04');
  assert.deepEqual(closed.map((paper) => paper.id), ['in']);
  const open = selectSpread(papers, 1, '2025-12-05', '2026-12-05', { openEnd: true });
  assert.deepEqual(open.map((paper) => paper.id), ['after']);
});

test('the newest paper in a slice beats an older one in that same slice', () => {
  const papers = [
    { id: 'early', published: '2026-01-15' },
    { id: 'later', published: '2026-02-02' },
  ];
  const kept = selectSpread(papers, 1, '2026-01-01', '2026-02-28');
  assert.deepEqual(kept.map((paper) => paper.id), ['later']);
});

test('queue plans ask for each slot of the window, not one newest page', () => {
  const cutoffs = bucketCutoffs(AS_OF);
  const plans = windowPlans(cutoffs, { lastYear: 6, oneToFiveYears: 6, older: 4 });
  assert.equal(plans.year.length, 6);
  assert.equal(plans.recent.length, 6);
  assert.equal(plans.year[0].from, '2025-12-05');
  assert.equal(plans.year.at(-1).to, null);
  assert.equal(plans.recent[0].from, '2021-12-05');
  assert.equal(plans.recent.at(-1).to, '2025-12-04');
  assert.ok(plans.recent.some((slice) => slice.to < '2024-01-01'));
  assert.equal(plans.classicTo, undefined);
  const recentDays = plans.recent.map((slice) => slice.from);
  assert.deepEqual(recentDays, [...recentDays].sort());
});

test('the weekly fetch does not request papers older than five years', () => {
  const config = JSON.parse(fs.readFileSync(new URL('../config/journals.json', import.meta.url), 'utf8'));
  assert.equal(config.perJournal.older ?? 0, 0);
  assert.equal(config.perJournal.lastYear, 8);
  assert.equal(config.perJournal.oneToFiveYears, 8);
  const cutoffs = bucketCutoffs(AS_OF);
  const base = 'primary_location.source.id:S1,has_abstract:true,type:article|review';
  const rows = openAlexFilters(base, cutoffs, config.perJournal);
  assert.equal(rows.length, 16);
  assert.deepEqual([...new Set(rows.map((row) => row.window))].sort(), ['recent', 'year']);
  for (const row of rows) {
    assert.equal(row.sort, 'publication_date:desc');
    assert.equal(row.filter.includes('cited_by_count'), false);
    const from = /from_publication_date:(\d{4}-\d{2}-\d{2})/.exec(row.filter);
    assert.ok(from, row.filter);
    assert.ok(from[1] >= cutoffs.recentFrom, row.filter);
    assert.equal(row.filter.includes(`to_publication_date:${cutoffs.classicTo}`) && !row.filter.includes('from_publication_date'), false);
  }
});
