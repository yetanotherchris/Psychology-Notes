/**
 * Write the static agent files next to the site: one markdown page per paper,
 * index.md, llms.txt, search.json, and sitemap.xml.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HEADERS, indexMarkdown, listedPapers, llmsText, paperMarkdown, searchIndex, sitemapXml } from '../src/agent-docs.js';
import { assignSlugs } from '../src/slug.js';
import { SITE_URL } from '../src/site.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const papersPath = path.join(root, 'public', 'data', 'papers.json');
const papersDir = path.join(root, 'public', 'papers');
const indexHtmlPath = path.join(root, 'index.html');

function ensureHead(html) {
  const canonical = `<link rel="canonical" href="${SITE_URL}/" />`;
  const alternate = `<link rel="alternate" type="text/markdown" href="${SITE_URL}/index.md" id="markdown-alternate" />`;
  const siteMeta = `<meta name="pp-site" content="${SITE_URL}" />`;
  let next = html;
  if (/<link rel="canonical"[^>]*>/.test(next)) next = next.replace(/<link rel="canonical"[^>]*>/, canonical);
  else next = next.replace('</head>', `    ${canonical}\n  </head>`);
  if (/<link rel="alternate" type="text\/markdown"[^>]*>/.test(next)) {
    next = next.replace(/<link rel="alternate" type="text\/markdown"[^>]*>/, alternate);
  } else next = next.replace('</head>', `    ${alternate}\n  </head>`);
  if (/<meta name="pp-site"[^>]*>/.test(next)) next = next.replace(/<meta name="pp-site"[^>]*>/, siteMeta);
  else next = next.replace('</head>', `    ${siteMeta}\n  </head>`);
  return next;
}

export function generateAgentDocs() {
  const data = JSON.parse(fs.readFileSync(papersPath, 'utf8'));
  const papers = assignSlugs(data.papers || []);
  const missing = (data.papers || []).some((paper, index) => paper.slug !== papers[index].slug);
  if (missing) {
    data.papers = papers;
    fs.writeFileSync(papersPath, `${JSON.stringify(data, null, 2)}\n`);
  }
  const feed = { ...data, papers };
  const listed = listedPapers(feed);
  fs.mkdirSync(papersDir, { recursive: true });
  const keep = new Set();
  for (const paper of listed) {
    const name = `${paper.slug}.md`;
    keep.add(name);
    fs.writeFileSync(path.join(papersDir, name), paperMarkdown(paper));
  }
  for (const name of fs.readdirSync(papersDir)) {
    if (name.endsWith('.md') && !keep.has(name)) fs.unlinkSync(path.join(papersDir, name));
  }
  fs.writeFileSync(path.join(root, 'public', 'index.md'), indexMarkdown(feed));
  fs.writeFileSync(path.join(root, 'public', 'llms.txt'), llmsText(feed));
  fs.writeFileSync(path.join(root, 'public', 'search.json'), `${JSON.stringify(searchIndex(feed))}\n`);
  fs.writeFileSync(path.join(root, 'public', 'sitemap.xml'), sitemapXml(feed));
  fs.writeFileSync(path.join(root, 'public', '_headers'), HEADERS);
  const html = fs.readFileSync(indexHtmlPath, 'utf8');
  const nextHtml = ensureHead(html);
  if (nextHtml !== html) fs.writeFileSync(indexHtmlPath, nextHtml);
  return listed.length;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const count = generateAgentDocs();
  console.log(`WROTE agent docs for ${count} papers`);
}
