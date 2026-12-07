import assert from 'node:assert/strict';
import test from 'node:test';
import { renderCard, renderItems, renderShell } from '../src/render.js';

const paper = {
  id: 'W1',
  headline: 'Anxiety drops after people partner up',
  plainSummary: 'People felt less anxious once they were in a relationship. Anxiety rose again after a breakup.',
  bullets: ['Couples were followed for two years.', 'Anxiety fell after pairing up.', 'It rose again after a breakup.'],
  quickSummary: 'Starting a relationship eased anxiety. Ending one brought it back.',
  quickPoints: ['Anxiety fell after pairing up', 'It rose again after a breakup', 'Couples were followed two years'],
  tags: ['attachment', 'emotion'],
  title: 'Of break-ups and new beginnings.',
  abstract: 'Full abstract text here about attachment dynamics over time in a long study of couples.',
  authors: ['Alex Example', 'Sam Rivera'],
  journal: 'Journal of Personality and Social Psychology',
  journalId: 'jpsp',
  published: '2026-12-03',
  url: 'https://doi.org/10.1000/example',
  doi: '10.1000/example',
  citedByCount: 4,
  slug: 'anxiety-drops',
  openAccess: { isOa: true, status: 'green', freeUrl: 'https://example.org/free.pdf', source: 'openalex' },
  openPractices: {
    preregistered: { evidence: 'The study was preregistered.', url: null, source: 'abstract' },
  },
  studyDetails: {
    approach: { value: 'quantitative', label: 'Quantitative', source: 'abstract', evidence: 'experiment' },
    participants: { n: 1717, k: null, label: 'N=1,717', source: 'abstract', evidence: 'N=1,717' },
    design: { value: 'longitudinal', label: 'Longitudinal', source: 'abstract', evidence: 'longitudinal' },
    effectSize: { type: null, value: null, label: 'Not reported', source: 'not reported', evidence: '' },
    significance: { label: 'Not reported', source: 'not reported', evidence: '' },
  },
};

test('Quick is the first face, Findings keeps the longer card, and Abstract has the real title', () => {
  const html = renderCard(paper, { shortName: 'JPSP', color: '#6f86c4' });
  const quickAt = html.indexOf('data-face="quick"');
  const findingsAt = html.indexOf('data-face="findings"');
  const paperAt = html.indexOf('data-face="paper"');
  assert.ok(quickAt > 0 && quickAt < findingsAt && findingsAt < paperAt);
  assert.match(html, /data-go="0"[^>]*>Quick</);
  assert.match(html, /aria-pressed="true"[^>]*>Quick</);
  const quick = html.slice(quickAt, findingsAt);
  const findings = html.slice(findingsAt, paperAt);
  const footerAt = html.indexOf('<footer');
  const paperFace = html.slice(paperAt, footerAt);
  const footer = html.slice(footerAt);
  const header = html.slice(0, html.indexOf('role="tablist"'));

  assert.match(quick, /class="quick-title[^"]*"[^>]*>Anxiety drops after people partner up</);
  assert.match(quick, /class="quick-summary[^"]*"[^>]*>Starting a relationship eased anxiety/);
  assert.match(quick, /Anxiety fell after pairing up/);
  assert.doesNotMatch(quick, /People felt less anxious once they were in a relationship/);

  assert.match(findings, /class="findings-title[^"]*"[^>]*>Anxiety drops after people partner up</);
  assert.match(findings, /People felt less anxious once they were in a relationship/);
  assert.doesNotMatch(findings, /Of break-ups and new beginnings/);
  assert.doesNotMatch(findings, /Full abstract text here/);
  assert.match(header, /class="card-date[^"]*"[^>]*>3 Dec 2026/);
  const tagsAt = header.indexOf('data-tag=');
  const dateAt = header.indexOf('card-date');
  assert.ok(dateAt > 0 && dateAt < tagsAt);
  assert.match(header, /title="Green open access"/);
  assert.match(header, /Open access/);
  assert.match(header, /Preregistered/);
  const row = header.slice(header.indexOf('flex flex-wrap'));
  assert.ok(row.indexOf('data-tag=') < row.indexOf('oa-badge'));
  assert.ok(row.indexOf('oa-badge') < row.indexOf('practice-badge'));
  assert.match(header, /data-tag="attachment"[^>]*rounded-full[^>]*cursor-pointer/);
  assert.match(header, /data-practice="access"/);
  assert.match(header, /data-practice="prereg"/);
  assert.match(html, /data-go="0"[^>]*bg-transparent/);
  assert.match(html, /data-go="0"[^>]*aria-pressed:bg-zinc-500/);
  assert.match(html, /data-go="0"[^>]*aria-pressed:text-white/);
  assert.match(html, /data-go="0"[^>]*rounded-md/);
  assert.doesNotMatch(html.match(/data-go="0"[^>]*/)[0], /bg-zinc-900/);
  assert.doesNotMatch(html, /data-step/);
  assert.doesNotMatch(html, /Previous panel/);
  assert.doesNotMatch(html, /Next panel/);
  assert.match(quick, /study-chips/);
  assert.match(quick, /<\/span> <span[^>]*class="[^"]*max-w-full/);
  assert.match(quick, />Quantitative</);
  assert.match(quick, />1,717 participants</);
  assert.doesNotMatch(quick, />Quant</);
  assert.doesNotMatch(quick, /N=1,717/);
  assert.match(findings, /Study details/);
  assert.match(findings, /Not reported/);
  assert.match(footer, /journal-badge/);
  assert.match(footer, /JPSP/);
  assert.doesNotMatch(footer, /Dec 2026/);
  assert.match(footer, /class="doi-link[^"]*" href="https:\/\/doi\.org\/10\.1000\/example">doi:10\.1000\/example/);
  assert.match(footer, /class="read-paper[^"]*rounded-md[^"]*" href="https:\/\/example\.org\/free\.pdf"[^>]*>Read the paper/);
  assert.match(footer, /journal-badge[^"]*rounded-full/);

  assert.match(paperFace, /class="markdown-link[^"]*"[^>]*href="https:\/\/instapsych\.yetanotherchris\.dev\/papers\/anxiety-drops\.md"/);
  assert.match(html, /data-slug="anxiety-drops"/);
  assert.match(paperFace, /class="paper-title[^"]*"[^>]*>Of break-ups and new beginnings</);
  assert.match(paperFace, /class="original-abstract[^"]*"[^>]*>Full abstract text here about attachment dynamics/);
  assert.match(paperFace, /Alex Example and Sam Rivera/);
  assert.match(paperFace, /Journal of Personality and Social Psychology/);
  assert.doesNotMatch(paperFace, /Read the paper/);
  assert.doesNotMatch(paperFace, /Anxiety drops after people partner up/);
});

test('journal and topic filters live in a drawer beside a wide feed', () => {
  const html = renderShell({
    journals: [{ id: 'jpsp', shortName: 'JPSP', color: '#6f86c4' }],
    tags: ['attachment', 'emotion'],
  });
  const headerEnd = html.indexOf('</header>');
  const header = html.slice(0, headerEnd);
  const drawerStart = html.indexOf('id="filters"');
  const drawerEnd = html.indexOf('id="feed-column"');
  const drawer = html.slice(drawerStart, drawerEnd);
  assert.match(header, /id="filters-toggle"/);
  assert.match(header, /aria-expanded="false"/);
  assert.match(header, /aria-controls="filters"/);
  assert.match(header, />Filters</);
  assert.doesNotMatch(header, /data-journal=/);
  assert.match(drawer, /Journals/);
  assert.match(drawer, /Topics/);
  assert.match(drawer, /data-journal="jpsp"/);
  assert.match(drawer, /data-tag="attachment"/);
  assert.match(drawer, /id="filters-close"/);
  assert.match(html, /max-w-\[1030px\]/);
  assert.match(html, /id="feed" class="flex flex-col gap-4"/);
  assert.doesNotMatch(html, /xl:grid-cols-2/);
  assert.match(html, /max-w-\[580px\]/);
  assert.match(html, /class="header-filters/);
  assert.match(html, /data-section-toggle="journals"[^>]*aria-expanded="false"/);
  assert.match(html, /data-section-toggle="topics"/);
  assert.match(html, /data-section-toggle="science"/);
  assert.match(html, /class="site-title[^"]*"[^>]*>InstaPsych</);
  assert.match(html, /id="search"/);
  assert.match(html, /id="search-clear"/);
  assert.match(drawer, /Open science/);
  assert.match(drawer, /data-practice="access"/);
  assert.match(drawer, /data-practice="prereg"/);
  const sortAt = drawer.indexOf('>Sort by<');
  const journalsAt = drawer.indexOf('>Journals<');
  const topicsAt = drawer.indexOf('>Topics<');
  const scienceAt = drawer.indexOf('>Open science<');
  const aboutAt = drawer.indexOf('>About<');
  assert.ok(sortAt > 0 && sortAt < journalsAt && journalsAt < topicsAt && topicsAt < scienceAt && scienceAt < aboutAt);
  assert.match(drawer, /data-section-toggle="sort"[^>]*aria-expanded="false"/);
  assert.match(drawer, /data-sort="random"[^>]*aria-pressed="true"[^>]*>Random</);
  assert.match(drawer, /data-sort="latest"[^>]*aria-pressed="false"[^>]*>Latest</);
  assert.match(drawer, /data-sort="random"[^>]*dark:aria-pressed:bg-zinc-100[^"]*dark:aria-pressed:text-zinc-900/);
  assert.match(drawer, /data-sort="latest"[^>]*aria-pressed:bg-zinc-900[^"]*dark:aria-pressed:bg-zinc-100/);
  assert.match(drawer, /id="about-title"[^>]*data-section-toggle="about"[^>]*aria-expanded="false"[^>]*aria-controls="section-about"/);
  assert.match(drawer, /id="section-about"[^>]*hidden/);
  assert.match(drawer, /InstaPsych provides summaries of new papers from twenty-eight leading psychology journals\. Updated every Monday\./);
  assert.doesNotMatch(drawer, /Older, widely cited/);
  assert.doesNotMatch(drawer, /classic/i);
  assert.match(drawer, /class="about-link[^"]*"[^>]*href="https:\/\/github\.com\/yetanotherchris\/Psychology-Notes\/blob\/main\/instapsych\/README\.md"[^>]*target="_blank"[^>]*rel="noopener"[^>]*>Github</);
  assert.doesNotMatch(html, /data-section-toggle="date"/);
  assert.doesNotMatch(html, /By year/);
  assert.doesNotMatch(html, /id="date-ranges"/);
  assert.doesNotMatch(html, /id="date-months"/);
  assert.doesNotMatch(html, /data-range=/);
  assert.doesNotMatch(html, /Past week/);
});

test('a random feed draws no date-window headings', () => {
  const papers = [
    { id: 'new', published: '2026-11-01', headline: 'Newer finding', title: 'New title', abstract: 'New abstract.' },
    { id: 'mid', published: '2025-06-01', headline: 'Middle finding', title: 'Mid title', abstract: 'Mid abstract.' },
    { id: 'old', published: '2010-01-01', headline: 'Older finding', title: 'Old title', abstract: 'Old abstract.' },
  ];
  const journals = new Map();
  const flat = renderItems(papers, 0, papers, journals, '2026-12-05', { sections: false, windowYears: 2 });
  assert.doesNotMatch(flat, /<h3/);
  assert.doesNotMatch(flat, /This past year/);
  assert.doesNotMatch(flat, /Older, widely cited/);
  assert.ok(flat.indexOf('data-id="new"') < flat.indexOf('data-id="mid"'));
  const twoYear = renderItems(papers, 0, papers, journals, '2026-12-05', { windowYears: 2 });
  assert.match(twoYear, /This past year/);
  assert.match(twoYear, /One to two years ago/);
  assert.doesNotMatch(twoYear, /One to five years ago/);
  assert.doesNotMatch(twoYear, /Older, widely cited/);
  const fiveYear = renderItems(papers, 0, papers, journals, '2026-12-05', { windowYears: 5 });
  assert.match(fiveYear, /One to five years ago/);
  assert.doesNotMatch(fiveYear, /Older, widely cited/);
});

test('hyphenated topic ids display with spaces', () => {
  const html = renderCard({
    ...paper,
    tags: ['personality-disorders', 'mental-health'],
  }, { shortName: 'JPSP', color: '#6f86c4' });
  assert.match(html, /data-tag="personality-disorders"[^>]*>#personality disorders</);
  assert.match(html, /data-tag="mental-health"[^>]*>#mental health</);
  const drawer = renderShell({
    journals: [{ id: 'jpsp', shortName: 'JPSP', color: '#6f86c4' }],
    tags: ['personality-disorders', 'mental-health'],
  });
  assert.match(drawer, /data-tag="personality-disorders"[^>]*>#personality disorders</);
});
