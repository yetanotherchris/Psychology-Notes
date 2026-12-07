import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { cardErrors } from '../src/rewrite.js';
import { accumulatePapers, classifyRefresh, thinSelection, windowCap } from '../src/refresh.js';
import { abstractDisagreesWithTitle } from '../src/text.js';

const saved = {
  id: 'W1',
  doi: '10.1000/a',
  journalId: 'jpsp',
  summaryMode: 'llm',
  headline: 'Anxiety drops after people partner up',
  plainSummary: 'People felt less anxious once they were in a relationship. Anxiety rose again after a breakup.',
  bullets: ['Couples were followed for two years.', 'Anxiety fell after pairing up.', 'It rose again after a breakup.'],
  quickSummary: 'A new relationship eased anxiety. A breakup brought it back.',
  quickPoints: ['New couples felt calmer', 'Breakups raised anxiety', 'The shift showed up within months'],
  tags: ['attachment', 'emotion'],
};

test('the same OpenAlex id or DOI is not a new paper', () => {
  const same = classifyRefresh([saved], [{ id: 'W1', doi: '10.1000/a', journalId: 'jpsp', title: 'New title' }]);
  assert.equal(same.unchanged, true);
  assert.equal(same.needsRewrite.length, 0);

  const relinked = classifyRefresh(
    [{ ...saved, id: 'doi:10.1000/a' }],
    [{ id: 'W9', doi: 'https://doi.org/10.1000/A', journalId: 'jpsp' }],
  );
  assert.equal(relinked.added.length, 0);
  assert.equal(relinked.removed.length, 0);
  assert.equal(relinked.unchanged, true);
});

test('a new paper is queued and an existing saved paper stays', () => {
  const report = classifyRefresh(
    [saved],
    [{ id: 'W2', doi: '10.1000/b', journalId: 'jpsp', title: 'Another paper' }],
  );
  assert.equal(report.unchanged, false);
  assert.equal(report.added.length, 1);
  assert.equal(report.removed.length, 0);
  assert.deepEqual(report.needsRewrite.map((paper) => paper.id), ['W2']);
  assert.equal(report.perJournal.jpsp.added, 1);
  assert.equal(report.perJournal.jpsp.removed, 0);
  const { papers } = accumulatePapers(
    [saved],
    [{ id: 'W2', doi: '10.1000/b', journalId: 'jpsp', title: 'Another paper' }],
  );
  assert.deepEqual(papers.map((paper) => paper.id), ['W1', 'W2']);
});

test('the checked-in feed matches itself and is not thin', () => {
  const data = JSON.parse(fs.readFileSync(new URL('../public/data/papers.json', import.meta.url), 'utf8'));
  const config = JSON.parse(fs.readFileSync(new URL('../config/journals.json', import.meta.url), 'utf8'));
  const report = classifyRefresh(data.papers, data.papers);
  assert.equal(report.unchanged, true);
  assert.equal(windowCap(config), 16);
  const thin = thinSelection(data.papers, config.journals);
  assert.equal(thin.ok, true);
  assert.equal(thin.total, data.papers.length);
  assert.ok(thin.total >= config.journals.length * 8);
});

test('existing papers are never dropped', () => {
  const kept = {
    ...saved,
    title: 'Sleep and the learning of names',
    abstract: 'Adults who slept poorly remembered fewer new names the next day than adults who slept well.',
    abstractSource: 'semanticscholar',
  };
  const omitted = accumulatePapers([kept], []);
  assert.equal(omitted.papers.length, 1);
  assert.equal(omitted.papers[0].id, 'W1');
  assert.equal(omitted.added.length, 0);

  const sameTitle = accumulatePapers(
    [kept],
    [{ id: 'W9', doi: '10.1000/zzz', title: 'Sleep and the learning of names!', journalId: 'jpsp', abstract: 'A different abstract that is long enough to look like a new paper about sleep and names.' }],
  );
  assert.equal(sameTitle.papers.length, 1);
  assert.equal(sameTitle.papers[0].abstractSource, 'semanticscholar');
  assert.equal(sameTitle.added.length, 0);
});

test('an existing abstract is not overwritten when the fresh abstract fails the language check', () => {
  const english = 'Reigning measures of psychological well-being have little theoretical grounding, despite an extensive literature on the contours of positive functioning. Three hundred and twenty-one men and women rated themselves on these measures.';
  const spanish = 'El objetivo de la investigacion que dio origen a este articulo fue caracterizar las condiciones de vida y el bienestar de los adolescentes damnificados por las altas lluvias en un municipio del departamento, como primera fase de un proyecto de intervencion.';
  const title = 'Happiness is everything, or is it? Explorations on the meaning of psychological well-being.';
  assert.equal(abstractDisagreesWithTitle(title, spanish), true);
  assert.equal(abstractDisagreesWithTitle(title, english), false);
  const kept = {
    ...saved,
    id: 'W1966603703',
    title,
    abstract: english,
    abstractSource: 'semanticscholar',
    citedByCount: 10,
  };
  const dropped = accumulatePapers([kept], []);
  assert.equal(dropped.papers[0].abstract, english);
  assert.equal(dropped.papers[0].abstractSource, 'semanticscholar');
  const offered = accumulatePapers([kept], [{
    ...kept,
    abstract: spanish,
    abstractSource: 'openalex',
    citedByCount: 50,
    headline: 'This replacement headline must not land',
  }]);
  assert.equal(offered.papers.length, 1);
  assert.equal(offered.papers[0].abstract, english);
  assert.equal(offered.papers[0].abstractSource, 'semanticscholar');
  assert.equal(offered.papers[0].headline, saved.headline);
  assert.equal(offered.papers[0].citedByCount, 50);
});

test('the per-journal fetch cap does not limit the saved feed', () => {
  const existing = Array.from({ length: 20 }, (_, index) => ({
    ...saved,
    id: `W${index}`,
    doi: `10.1000/${index}`,
    title: `Distinct anxiety paper number ${index} in this journal`,
  }));
  const extra = {
    ...saved,
    id: 'W99',
    doi: '10.1000/99',
    title: 'Distinct memory paper number 99 in this journal',
  };
  const { papers } = accumulatePapers(existing, [extra]);
  assert.equal(papers.length, 21);
  assert.ok(papers.length > windowCap({ perJournal: { lastYear: 6, oneToFiveYears: 6, older: 4 } }));
});

test('a rewrite is rejected when it copies the title or the abstract', () => {
  const paper = {
    title: 'Sleep and the learning of names',
    abstract: 'Adults who slept poorly remembered fewer new names the next day than adults who slept well. A second group showed the same gap.',
  };
  const good = {
    headline: 'Poor sleep makes new names harder to remember',
    plainSummary: 'A bad night made the names learned before bed harder to recall. Older adults showed the same pattern.',
    bullets: ['People learned names before sleep.', 'Poor sleepers recalled fewer.', 'The gap remained in older adults.'],
    tags: ['memory', 'health'],
    quickSummary: 'A bad night made newly learned names harder to recall.',
    quickPoints: ['Names were learned before bed', 'Poor sleep cut next-day recall', 'Older adults showed the same gap'],
  };
  assert.deepEqual(cardErrors(good, paper, { phrase: true }), []);
  assert.ok(cardErrors({ ...good, headline: 'This paper finds a sleep effect' }, paper).includes('headline opener'));
  assert.ok(cardErrors({ ...good, headline: paper.title }, paper).includes('headline copies the title'));
  assert.ok(cardErrors({ ...good, tags: ['not-a-tag', 'memory'] }, paper).some((error) => error.startsWith('bad tag')));
  assert.ok(cardErrors({
    ...good,
    plainSummary: paper.abstract,
  }, paper).includes('summary copies the abstract'));
});
