import assert from 'node:assert/strict';
import test from 'node:test';
import { fallbackCard, guessTags, parseCardRewrite, sharesLongPhrase } from '../src/rewrite.js';
import { rewriteCard } from '../src/llm.js';

const card = {
  headline: 'Poor sleep makes new names harder to remember',
  plainSummary: 'Adults who slept badly forgot more of the names they had just learned. The same gap showed up in older adults.',
  bullets: ['Two groups learned names before bed.', 'Poor sleepers recalled fewer names.', 'Age did not remove the gap.'],
  quickSummary: 'A bad night made newly learned names harder to recall.',
  quickPoints: ['Names were learned before bed', 'Poor sleep cut next-day recall', 'Older adults showed the same gap'],
  tags: ['memory', 'health'],
};

test('ADHD, autism, and psychiatry wording get clinical topic tags', () => {
  const adhd = guessTags('ADHD symptoms and hyperactivity in adults');
  assert.ok(adhd.includes('mental-health'));
  assert.ok(adhd.includes('cognition'));
  const autism = guessTags('Autistic children and autism spectrum traits');
  assert.ok(autism.includes('mental-health'));
  assert.ok(autism.includes('development'));
  const psychiatry = guessTags('A psychiatry trial of psychiatric treatment');
  assert.ok(psychiatry.includes('mental-health'));
  assert.ok(psychiatry.includes('clinical'));
});

test('a fenced JSON card is accepted', () => {
  const parsed = parseCardRewrite(`\`\`\`json\n${JSON.stringify(card)}\n\`\`\``);
  assert.equal(parsed.headline, card.headline);
  assert.equal(parsed.tags.length, 2);
});

test('a copied abstract phrase is detected', () => {
  const abstract = 'Adults who slept badly forgot more of the names they had just learned in the lab the night before the test.';
  assert.equal(sharesLongPhrase(abstract, abstract), true);
  assert.equal(sharesLongPhrase('Sleep loss made new names harder to recall the next day.', abstract), false);
});

test('no key produces an extractive card that is not the paper title', async () => {
  const abstract = 'Adults who slept poorly remembered fewer new names the next day than adults who slept well. A second group of older adults showed the same gap. Sleep, not extra study time, accounted for the difference in the names they could recall.';
  const result = await rewriteCard({
    title: 'Sleep and the learning of names',
    abstract,
    env: {},
  });
  assert.equal(result.summaryMode, 'extractive');
  assert.notEqual(
    result.headline.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(),
    'sleep and the learning of names',
  );
  assert.ok(result.bullets.length >= 3 && result.bullets.length <= 5);
  assert.ok(result.tags.length >= 2 && result.tags.length <= 4);
  assert.equal(fallbackCard('Sleep and the learning of names', abstract).summaryMode, 'extractive');
});
