import assert from 'node:assert/strict';
import test from 'node:test';
import { extractiveSummary, stripNoise } from '../src/summary.js';
import { abstractDisagreesWithTitle, reconstructAbstract, splitSentences, stripJats } from '../src/text.js';

test('reconstructed abstracts keep word order and punctuation', () => {
  const text = reconstructAbstract({
    Hello: [0],
    world: [1],
    '.': [2],
    Next: [3],
  });
  assert.equal(text, 'Hello world. Next');
});

test('Crossref JATS abstracts become plain text', () => {
  const text = stripJats(
    '<jats:title>Abstract</jats:title><jats:p>People remember stories.</jats:p><jats:p>Names fade faster.</jats:p>',
  );
  assert.equal(text, 'People remember stories. Names fade faster.');
});

test('citation and statistic parentheses are removed', () => {
  const cleaned = stripNoise(
    'People give up sooner (Smith & Jones, 2019) after a hard task (p < .001, d = 0.42) in a large group (N = 486).',
  );
  assert.equal(cleaned, 'People give up sooner after a hard task in a large group.');
});

test('sentences survive abbreviations', () => {
  const sentences = splitSentences('Dr. Smith studied U.S. adults. Results showed a change.');
  assert.deepEqual(sentences, ['Dr. Smith studied U.S. adults.', 'Results showed a change.']);
});

test('extractive summary keeps two or three readable sentences from the abstract', () => {
  const abstract = [
    'People often believe that willpower is a limited resource.',
    'Across four experiments (N = 486), participants who held this belief were more likely to give up on a difficult puzzle after a previous effortful task (p < .001, d = 0.42).',
    'The effect was smaller when people were told that effort can be energizing (Smith & Jones, 2019).',
    'These findings suggest that beliefs about willpower change how long someone keeps going.',
  ].join(' ');
  const summary = extractiveSummary(abstract);
  const sentences = splitSentences(summary);
  assert.ok(sentences.length >= 2 && sentences.length <= 3);
  assert.match(summary, /willpower/i);
  assert.doesNotMatch(summary, /p\s*</);
  assert.doesNotMatch(summary, /2019/);
  assert.doesNotMatch(summary, /N = 486/);
  for (const sentence of sentences) {
    assert.match(abstract, new RegExp(sentence.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 24)));
  }
});

test('publisher boilerplate is left out of the summary', () => {
  const abstract = [
    'People remember stories better when they sleep soon afterward.',
    'A second experiment found the same benefit in older adults who learned names in the evening.',
    'Names were easier to recall after a full night than after a day spent awake.',
    '(PsycInfo Database Record (c) 2026 APA, all rights reserved)',
  ].join(' ');
  const summary = extractiveSummary(abstract);
  assert.doesNotMatch(summary, /PsycInfo|all rights reserved/i);
  assert.match(summary, /remember stories/i);
});

test('an English title rejects an abstract in another language', () => {
  const title = 'Happiness is everything, or is it? Explorations on the meaning of psychological well-being.';
  const spanish = 'El objetivo de la investigacion que dio origen a este articulo fue caracterizar las condiciones de vida y el bienestar de los adolescentes damnificados por las altas lluvias en un municipio del departamento, como primera fase de un proyecto de intervencion.';
  const english = 'Reigning measures of psychological well-being have little theoretical grounding, despite an extensive literature on the contours of positive functioning. Three hundred and twenty-one men and women rated themselves on these measures.';
  assert.equal(abstractDisagreesWithTitle(title, spanish), true);
  assert.equal(abstractDisagreesWithTitle(title, english), false);
  assert.equal(
    abstractDisagreesWithTitle('Psicología y Pueblos Indígenas', spanish),
    false,
  );
  assert.equal(
    abstractDisagreesWithTitle('Perceived organizational support.', 'Deux etudes mettent a l epreuve plusieurs hypotheses.'),
    false,
  );
});

test('papers with no usable abstract are skipped', () => {
  assert.equal(extractiveSummary(''), null);
  assert.equal(extractiveSummary('Too short to be an abstract.'), null);
});
