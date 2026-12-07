import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { addYears, bucketCutoffs, bucketOf, formatDay, orderPapers, papersWithinYears, utcDay } from '../src/order.js';
import { splitSentences } from '../src/summary.js';
import { openAccessErrors, practiceErrors } from '../src/open-science.js';
import { studyErrors } from '../src/study.js';
import { TAG_IDS } from '../src/tags.js';

const data = JSON.parse(fs.readFileSync(new URL('../public/data/papers.json', import.meta.url), 'utf8'));
const config = JSON.parse(fs.readFileSync(new URL('../config/journals.json', import.meta.url), 'utf8'));

test('seed dataset covers the journals with plain-English cards', () => {
  assert.ok(data.papers.length >= 100, `only ${data.papers.length} papers`);
  assert.equal(data.summaryMode, 'llm');
  const journalIds = new Set(config.journals.map((journal) => journal.id));
  const counts = new Map();
  const seen = new Set();
  for (const paper of data.papers) {
    assert.ok(!seen.has(paper.id), paper.id);
    seen.add(paper.id);
    assert.ok(paper.title.length > 8, paper.id);
    assert.ok(paper.abstract.length >= 80, paper.title);
    assert.equal(paper.summaryMode, 'llm');
    assert.equal(paper.summary, paper.plainSummary);
    assert.ok(paper.headline.length >= 12 && paper.headline.length <= 140, paper.headline);
    const headline = paper.headline.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const title = paper.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    assert.notEqual(headline, title, paper.id);
    assert.ok(!paper.abstract.includes(paper.plainSummary.slice(0, 80)), paper.id);
    const sentences = splitSentences(paper.plainSummary);
    assert.ok(sentences.length >= 1 && sentences.length <= 2, paper.plainSummary);
    assert.ok(paper.bullets.length >= 3 && paper.bullets.length <= 5, paper.id);
    assert.equal(paper.quickPoints.length, 3, paper.id);
    for (const point of paper.quickPoints) {
      const words = point.trim().split(/\s+/).length;
      assert.ok(words >= 2 && words <= 12, `${paper.id} ${point}`);
    }
    const quickSentences = splitSentences(paper.quickSummary);
    assert.ok(quickSentences.length >= 1 && quickSentences.length <= 2, paper.quickSummary);
    assert.notEqual(
      paper.quickSummary.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(),
      paper.plainSummary.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(),
    );
    assert.deepEqual(studyErrors(paper.studyDetails, paper.abstract), [], paper.id);
    assert.deepEqual(openAccessErrors(paper.openAccess), [], paper.id);
    assert.deepEqual(practiceErrors(paper.openPractices, paper.abstract), [], paper.id);
    assert.ok(paper.tags.length >= 2 && paper.tags.length <= 4, paper.id);
    for (const tag of paper.tags) assert.ok(TAG_IDS.has(tag), tag);
    assert.match(paper.url, /^https:\/\//);
    assert.ok(journalIds.has(paper.journalId), paper.journalId);
    assert.equal(typeof paper.citedByCount, 'number');
    assert.ok(paper.published);
    counts.set(paper.journalId, (counts.get(paper.journalId) || 0) + 1);
  }
  assert.ok(counts.size >= 8);
  for (const [id, count] of counts) {
    assert.ok(count >= 8, `${id} has ${count}`);
  }

  const asOf = data.asOf;
  const buckets = { year: 0, recent: 0, classic: 0 };
  for (const paper of data.papers) buckets[bucketOf(paper.published, asOf)] += 1;
  assert.ok(buckets.year > 0 && buckets.recent > 0 && buckets.classic > 0, JSON.stringify(buckets));

  const ordered = orderPapers(data.papers, { asOf, seed: data.shuffleSeed });
  const tags = ordered.ordered.map((paper) => bucketOf(paper.published, asOf));
  assert.match(tags.join(','), /^year(?:,year)*,recent(?:,recent)*,classic(?:,classic)*$/);
  for (let i = 1; i < ordered.year.length; i += 1) {
    assert.ok(ordered.year[i - 1].published >= ordered.year[i].published);
  }
  for (let i = 1; i < ordered.recent.length; i += 1) {
    assert.ok(ordered.recent[i - 1].published >= ordered.recent[i].published);
  }
  const cites = ordered.classic.map((paper) => paper.citedByCount);
  const sorted = cites.slice().sort((a, b) => b - a);
  assert.notDeepEqual(cites, sorted);

  const five = papersWithinYears(data.papers, asOf, 5);
  const two = papersWithinYears(data.papers, asOf, 2);
  assert.ok(buckets.classic > 0);
  assert.ok(two.length >= 20);
  assert.ok(five.length > two.length);
  assert.ok(five.length < data.papers.length);
  assert.ok(five.every((paper) => bucketOf(paper.published, asOf) !== 'classic'));
});

test('last-year and one-to-five-year papers are spread across those windows', () => {
  const cutoffs = bucketCutoffs(data.asOf);
  const recent = data.papers.filter((paper) => bucketOf(paper.published, data.asOf) === 'recent');
  const year = data.papers.filter((paper) => bucketOf(paper.published, data.asOf) === 'year');
  const earlyRecent = formatDay(addYears(utcDay(cutoffs.recentTo), -2));
  assert.ok(
    recent.some((paper) => paper.published < earlyRecent),
    `recent papers start at ${recent.map((paper) => paper.published).sort()[0]}`,
  );
  const midYear = formatDay(addYears(utcDay(cutoffs.asOf), 0));
  const halfway = `${midYear.slice(0, 4)}-06-01`;
  assert.ok(
    year.some((paper) => paper.published < halfway && paper.published >= cutoffs.yearFrom),
    `year papers start at ${year.map((paper) => paper.published).sort()[0]}`,
  );
});
