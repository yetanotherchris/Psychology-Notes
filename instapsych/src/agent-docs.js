import { MAX_YEARS, orderPapers, papersWithinYears } from './order.js';
import { formatIssueDate } from './format.js';
import { participantSummary } from './study.js';
import { SITE_NAME, SITE_TAGLINE, siteUrl } from './site.js';
import { tagLabel } from './tags.js';

function linkText(value) {
  return String(value || '').replace(/\[/g, '\\[').replace(/\]/g, '\\]');
}

function doiOf(paper) {
  return String(paper.doi || '').replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '').trim();
}

function openScienceLine(paper) {
  const flags = [];
  if (paper.openAccess?.isOa) {
    const status = paper.openAccess.status ? ` (${paper.openAccess.status})` : '';
    flags.push(`Open access${status}`);
  }
  if (paper.openPractices?.openData) flags.push('Open data');
  if (paper.openPractices?.openMaterials) flags.push('Open materials');
  if (paper.openPractices?.preregistered) flags.push('Preregistered');
  return flags.length ? flags.join(', ') : 'None reported';
}

function detail(label, value) {
  return `- **${label}:** ${value || 'Not reported'}`;
}

export function paperMarkdown(paper) {
  const doi = doiOf(paper);
  const doiUrl = doi ? `https://doi.org/${doi}` : '';
  const paperUrl = paper.url || doiUrl;
  const free = paper.openAccess?.isOa && paper.openAccess.freeUrl ? paper.openAccess.freeUrl : '';
  const date = formatIssueDate(paper.published) || 'Not reported';
  const tags = (paper.tags || []).map((tag) => `#${tagLabel(tag)}`).join(' ');
  const points = (paper.quickPoints || []).map((item) => `- ${item}`).join('\n');
  const bullets = (paper.bullets || []).map((item) => `- ${item}`).join('\n');
  const details = paper.studyDetails || {};
  const lines = [
    `# ${paper.headline}`,
    '',
    detail('Date', date),
    detail('Journal', paper.journal),
    detail('DOI', doiUrl || 'Not reported'),
    detail('Paper', paperUrl || 'Not reported'),
  ];
  if (free) lines.push(detail('Free copy', free));
  lines.push(
    detail('Tags', tags || 'None'),
    detail('Open science', openScienceLine(paper)),
    '',
    '## Quick',
    '',
    paper.quickSummary || '',
    '',
    points,
    '',
    '## Findings',
    '',
    paper.plainSummary || '',
    '',
    bullets,
    '',
    '## Study details',
    '',
    detail('Approach', details.approach?.label),
    detail('Participants', participantSummary(details.participants)),
    detail('Design', details.design?.label),
    detail('Effect size', details.effectSize?.label),
    detail('Significance', details.significance?.label),
    '',
    '## Paper',
    '',
    `**Title:** ${paper.title || ''}`,
    '',
    paper.abstract || '',
    '',
    `Permalink: ${siteUrl(`/#/p/${paper.slug}`)}`,
    '',
  );
  return `${lines.join('\n')}\n`;
}

/** Papers the site can show, and the only papers the agent files list. */
export function listedPapers(data) {
  return papersWithinYears(data.papers || [], data.asOf, MAX_YEARS);
}

export function orderedPapers(data) {
  return orderPapers(listedPapers(data), { asOf: data.asOf, seed: data.shuffleSeed }).ordered;
}

export function indexMarkdown(data) {
  const lines = [
    `# ${SITE_NAME}`,
    '',
    SITE_TAGLINE,
    '',
    '## Papers',
    '',
  ];
  for (const paper of orderedPapers(data)) {
    const date = formatIssueDate(paper.published);
    lines.push(`- [${linkText(paper.headline)}](${siteUrl(`/papers/${paper.slug}.md`)}) — ${paper.journal}, ${date}`);
  }
  lines.push('');
  return `${lines.join('\n')}\n`;
}

export function llmsText(data) {
  const papers = orderedPapers(data);
  const items = papers.map((paper) => {
    const date = formatIssueDate(paper.published);
    return `- [${linkText(paper.headline)}](${siteUrl(`/papers/${paper.slug}.md`)}): ${paper.journal}, ${date}`;
  });
  return `# ${SITE_NAME}

> ${SITE_TAGLINE}

A static feed of papers from the last five years, drawn from twenty-eight leading psychology journals. Each paper has a plain-language Quick face, a Findings summary, study details taken from the paper, and the original abstract.

## Docs

- [Latest papers](${siteUrl('/index.md')}): the feed as markdown, with a link to every paper
- [Search index](${siteUrl('/search.json')}): compact JSON for agents (slug, headline, title, date, journal, tags, doi, quick points, markdown URL)
- [Sitemap](${siteUrl('/sitemap.xml')}): every public URL

## Papers

${items.join('\n')}
`;
}

export function searchIndex(data) {
  return {
    papers: listedPapers(data).map((paper) => ({
      slug: paper.slug,
      headline: paper.headline,
      title: paper.title,
      date: String(paper.published || '').slice(0, 10),
      journal: paper.journal,
      tags: paper.tags || [],
      doi: doiOf(paper),
      quickPoints: paper.quickPoints || [],
      md: siteUrl(`/papers/${paper.slug}.md`),
    })),
  };
}

export function sitemapXml(data) {
  const urls = [
    siteUrl('/'),
    siteUrl('/index.md'),
    siteUrl('/llms.txt'),
    siteUrl('/search.json'),
    ...orderedPapers(data).map((paper) => siteUrl(`/papers/${paper.slug}.md`)),
  ];
  const body = urls.map((loc) => `  <url><loc>${loc}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export const HEADERS = `/papers/*
  Content-Type: text/markdown; charset=utf-8

/*.md
  Content-Type: text/markdown; charset=utf-8

/llms.txt
  Content-Type: text/plain; charset=utf-8

/search.json
  Content-Type: application/json; charset=utf-8

/sitemap.xml
  Content-Type: application/xml; charset=utf-8
`;
