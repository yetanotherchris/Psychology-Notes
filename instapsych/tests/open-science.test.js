import assert from 'node:assert/strict';
import test from 'node:test';
import { detectPractices, openAccessRecord } from '../src/open-science.js';
import { filterPapers } from '../src/page.js';
import { detectSampleUnit, duplicateChipErrors, extractStudyDetails, normalizeStudyDetails, studyChipParts } from '../src/study.js';

test('practice badges require an explicit statement', () => {
  const plain = detectPractices('The model uses a public archive and a github.com link is not described.');
  assert.equal(plain.openData, null);
  assert.equal(plain.openMaterials, null);
  assert.equal(plain.preregistered, null);

  const used = detectPractices('Using publicly available nationwide data, we fit a forecasting model.');
  assert.equal(used.openData, null);

  const shared = detectPractices('We present the vaccine rollout dataset, a global public dataset that tracks coverage.');
  assert.match(shared.openData.evidence, /public dataset/);

  const prereg = detectPractices('This preregistered study shows a small effect.');
  assert.match(prereg.preregistered.evidence, /preregistered/);
  assert.equal(prereg.preregistered.url, null);
});

test('open access uses the OpenAlex status and free location', () => {
  const record = openAccessRecord({
    is_oa: true,
    status: 'hybrid',
    pdf: 'https://example.org/paper.pdf',
    landing: 'https://doi.org/10.1000/example',
  });
  assert.equal(record.isOa, true);
  assert.equal(record.status, 'hybrid');
  assert.equal(record.freeUrl, 'https://example.org/paper.pdf');
  assert.equal(openAccessRecord({ is_oa: false, status: 'closed' }).freeUrl, null);
});

test('study details do not invent a sample size', () => {
  const details = extractStudyDetails('A commentary with no sample argues that the theory is incomplete.');
  assert.equal(details.approach.label, 'Theoretical');
  assert.equal(details.participants.label, 'N/A');
  assert.equal(details.participants.n, null);

  const counted = extractStudyDetails('In a longitudinal survey, N = 1,717 adults completed both waves.');
  assert.equal(counted.participants.n, 1717);
  assert.equal(counted.design.label, 'Longitudinal');
  assert.match(counted.participants.evidence, /1,717/);
});

test('study chips spell out abbreviations and skip missing fields', () => {
  const parts = studyChipParts({
    approach: { value: 'mixed', label: 'Mixed' },
    participants: { label: 'k=12 · N=1,717' },
    design: { value: 'computational/modelling', label: 'Computational' },
    effectSize: { type: 'd', value: '0.32', label: 'd=0.32' },
    significance: { label: 'not significant' },
  });
  assert.deepEqual(parts, [
    'Mixed methods',
    '12 studies · 1,717 participants',
    'Computational model',
    "Cohen's d = 0.32",
    'Not significant',
  ]);
  const qualitative = studyChipParts({
    approach: { value: 'qualitative', label: 'Qualitative' },
    participants: { label: 'Not reported' },
    design: { label: 'N/A' },
  });
  assert.deepEqual(qualitative, ['Qualitative']);
  assert.equal(
    studyChipParts({ participants: { label: 'N=16,732; N=12,167' } })[0],
    '2 samples: 16,732 and 12,167 participants',
  );
  assert.equal(
    studyChipParts({ participants: { label: 'N=16,732; N=12,167', sampleUnit: 'panels' } })[0],
    '2 panels: 16,732 and 12,167 participants',
  );
  assert.equal(
    studyChipParts({ participants: { label: 'N=57; N=76; N=95', sampleUnit: 'experiments' } })[0],
    '3 experiments: 57, 76 and 95 participants',
  );
  assert.equal(
    studyChipParts({ participants: { label: 'N=229; N=150; N=601; N=333; N=549,059; N=841', sampleUnit: 'studies' } })[0],
    '6 studies: 551,213 participants total',
  );
  assert.equal(
    studyChipParts({ participants: { label: 'k=45 · N=38,591; N=30,677; N=21,100' } })[0],
    '45 studies · 3 samples: 90,368 participants total',
  );
  const repeated = {
    approach: { value: 'theoretical', label: 'Theoretical' },
    design: { value: 'theoretical', label: 'Theoretical' },
  };
  assert.deepEqual(studyChipParts(repeated), ['Theoretical']);
  assert.equal(duplicateChipErrors(repeated).length, 1);
  const collapsed = normalizeStudyDetails(repeated);
  assert.equal(collapsed.design.label, 'N/A');
  assert.deepEqual(duplicateChipErrors(collapsed), []);
});

test('sample unit comes only from a numbered phrase in the abstract', () => {
  assert.equal(detectSampleUnit('Across three experiments, N = 57, N = 76, and N = 95 adults took part.').unit, 'experiments');
  assert.equal(detectSampleUnit('The present study uses two longitudinal data sets (N = 16,732 and N = 12,167).'), null);
  assert.equal(detectSampleUnit('Across two studies and three experiments, samples differed.'), null);
  const details = extractStudyDetails('Across three experiments, N = 57, N = 76, and N = 95 adults took part.');
  assert.equal(details.participants.sampleUnit, 'experiments');
  assert.match(details.participants.sampleUnitEvidence, /three experiments/);
});

test('open-science filters combine with journal and topic', () => {
  const papers = [
    { id: 'a', journalId: 'jpsp', tags: ['social'], openAccess: { isOa: true }, openPractices: { preregistered: { evidence: 'x' } } },
    { id: 'b', journalId: 'jpsp', tags: ['social'], openAccess: { isOa: false }, openPractices: {} },
    { id: 'c', journalId: 'jep-general', tags: ['memory'], openAccess: { isOa: true }, openPractices: { openData: { evidence: 'y' } } },
  ];
  const both = filterPapers(papers, { journalId: 'jpsp', tag: 'social', openAccess: true, preregistered: true });
  assert.deepEqual(both.map((paper) => paper.id), ['a']);
  const data = filterPapers(papers, { openData: true });
  assert.deepEqual(data.map((paper) => paper.id), ['c']);
});
