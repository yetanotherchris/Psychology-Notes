import assert from 'node:assert/strict';
import test from 'node:test';
import { indexMarkdown, llmsText, paperMarkdown, searchIndex, sitemapXml } from '../src/agent-docs.js';
import { SITE_URL } from '../src/site.js';

const data = {
  asOf: '2026-12-05',
  shuffleSeed: 1,
  papers: [
    {
      id: 'W1',
      slug: 'anxiety-drops',
      headline: 'Anxiety drops after people partner up',
      plainSummary: 'People felt less anxious once they were in a relationship.',
      bullets: ['Couples were followed.'],
      quickSummary: 'Starting a relationship eased anxiety.',
      quickPoints: ['Anxiety fell after pairing up', 'It rose after a breakup', 'Couples were followed'],
      tags: ['attachment'],
      title: 'Of break-ups and new beginnings',
      abstract: 'Full abstract text about attachment.',
      journal: 'Journal of Personality and Social Psychology',
      published: '2026-12-03',
      doi: '10.1000/example',
      url: 'https://doi.org/10.1000/example',
      openAccess: { isOa: true, status: 'green', freeUrl: 'https://example.org/free.pdf' },
      studyDetails: {
        approach: { label: 'Quantitative' },
        participants: { label: 'N=1,717', n: 1717 },
        design: { label: 'Longitudinal' },
        effectSize: { label: 'Not reported' },
        significance: { label: 'Not reported' },
      },
    },
    {
      id: 'W1983',
      slug: 'old-symptom-checklist',
      headline: 'A brief symptom checklist stands in well for the longer SCL-90-R',
      journal: 'Psychological Medicine',
      published: '1983-08-01',
      doi: '10.1000/old',
    },
  ],
};

test('agent files use the configured site name and absolute URLs', () => {
  const page = paperMarkdown(data.papers[0]);
  assert.match(page, /^# Anxiety drops after people partner up/);
  assert.match(page, /10\.1000\/example/);
  assert.match(page, /https:\/\/example\.org\/free\.pdf/);
  assert.match(page, /## Quick/);
  assert.match(page, /1,717 participants/);
  assert.match(page, /## Findings/);
  assert.match(page, /## Study details/);
  assert.match(page, /Not reported/);
  assert.match(page, new RegExp(SITE_URL.replace(/[.]/g, '\\.')));
  const index = indexMarkdown(data);
  const llms = llmsText(data);
  assert.match(index, /^# InstaPsych/);
  assert.match(index, /The latest papers from psychology journals/);
  assert.ok(index.includes(`${SITE_URL}/papers/anxiety-drops.md`));
  assert.match(llms, /^# InstaPsych/);
  assert.ok(llms.includes(`${SITE_URL}/index.md`));
  assert.ok(llms.includes(`${SITE_URL}/search.json`));
  const search = searchIndex(data);
  assert.equal(search.papers.length, 1);
  assert.equal(search.papers[0].slug, 'anxiety-drops');
  assert.equal(search.papers[0].md, `${SITE_URL}/papers/anxiety-drops.md`);
  const sitemap = sitemapXml(data);
  assert.match(sitemap, new RegExp(`${SITE_URL}/papers/anxiety-drops\\.md`));
  assert.equal(index.includes('old-symptom-checklist'), false);
  assert.equal(llms.includes('old-symptom-checklist'), false);
  assert.equal(sitemap.includes('old-symptom-checklist'), false);
  assert.equal(search.papers.some((paper) => paper.slug === 'old-symptom-checklist'), false);
});
