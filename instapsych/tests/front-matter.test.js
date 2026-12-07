import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { isEditorialFrontMatter } from '../src/text.js';

const STUDY = {
  title: 'Evaluating the effect of positive childhood experiences on later psychiatric disorders',
  abstract: 'Adults who reported more positive childhood experiences had a lower chance of a psychiatric disorder in early adulthood. Depression showed the clearest reduction in a national cohort followed into their twenties.',
  type: 'article',
};

test('issue-overview abstracts are rejected', () => {
  const openings = [
    'This issue of the Journal begins with an overview authored by Dr. Ipsit Vahia from Harvard University that provides an update on current and developing technologies for potential use in psychiatric illnesses.',
    'In this issue, the journal previews studies of mental health apps, adolescent social media, and long-acting injectable antipsychotics for bipolar disorder.',
    'This issue surveys diagnostic tools, teen social media, and medication delivery for bipolar disorder across the articles that follow.',
    "In this month's issue, editors introduce research on psychiatric technology, app longevity, and adolescent substance experimentation.",
    'In this month’s issue, editors introduce research on psychiatric technology, app longevity, and adolescent substance experimentation.',
    'THIS ISSUE OF THE JOURNAL begins with an overview of technologies for psychiatric diagnosis and treatment, then previews the research articles that follow.',
  ];
  for (const abstract of openings) {
    assert.equal(isEditorialFrontMatter({ ...STUDY, abstract }), true, abstract.slice(0, 48));
  }
});

test('a title that starts with In This Issue is rejected', () => {
  assert.equal(isEditorialFrontMatter({
    ...STUDY,
    title: 'In This Issue: Technology, Social Media, and Mental Health Apps',
  }), true);
  assert.equal(isEditorialFrontMatter({
    ...STUDY,
    title: '  in this issue ',
  }), true);
});

test('editorial, erratum, and paratext work types are rejected', () => {
  for (const type of ['editorial', 'Erratum', 'PARATEXT', 'https://openalex.org/types/editorial']) {
    assert.equal(isEditorialFrontMatter({ ...STUDY, type }), true, type);
  }
});

test('real studies that mention an issue later are kept', () => {
  assert.equal(isEditorialFrontMatter(STUDY), false);
  assert.equal(isEditorialFrontMatter({
    title: 'Does global slowing explain age effects in inhibitory control?',
    abstract: 'A long-standing debate in the study of cognitive aging centers around the issue of whether aging results in a selective deficit in inhibition or a general slowing of responses across tasks.',
    type: 'article',
  }), false);
  assert.equal(isEditorialFrontMatter({
    title: 'Assessing the fitting propensity of factor models.',
    abstract: 'Model selection is an omnipresent issue in structural equation modeling. When deciding among competing theories, researchers compared how often each model fit data it was not built to explain.',
    type: 'review',
  }), false);
  assert.equal(isEditorialFrontMatter({
    title: 'Resolving the complexity-flexibility dilemma in multi-issue negotiations',
    abstract: 'Multi-issue negotiations present a complexity-flexibility dilemma. Nested grouping helped negotiators find trade-offs that a flat grouping of the same issues did not.',
    type: 'journal-article',
  }), false);
  assert.equal(isEditorialFrontMatter({
    ...STUDY,
    title: 'Inside this issue of memory research',
    abstract: 'This research addresses a long-standing issue in memory. Adults recalled more items when the cue matched the setting in which they had studied the list.',
    type: '',
  }), false);
});

test('the saved feed has no issue overviews', () => {
  const data = JSON.parse(fs.readFileSync(new URL('../public/data/papers.json', import.meta.url), 'utf8'));
  const hits = data.papers.filter((paper) => isEditorialFrontMatter(paper) || paper.id === 'W7241956687');
  assert.deepEqual(hits.map((paper) => paper.id), []);
});
