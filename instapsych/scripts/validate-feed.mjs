/**
 * Check public/data/papers.json without a test runner.
 * Includes the Quick tab: quickSummary and exactly three quickPoints.
 * Exit 0 prints OK. Exit 1 prints one line per problem.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bucketOf, orderPapers, papersWithinYears, MAX_YEARS } from '../src/order.js';
import { openAccessErrors, practiceErrors } from '../src/open-science.js';
import { cardErrors } from '../src/rewrite.js';
import { studyErrors, duplicateChipErrors, duplicateTagErrors } from '../src/study.js';
import { SITE_URL } from '../src/site.js';
import { doiKey, thinSelection } from '../src/refresh.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'public', 'data', 'papers.json'), 'utf8'));
const config = JSON.parse(fs.readFileSync(path.join(root, 'config', 'journals.json'), 'utf8'));
const errors = [];
const seenId = new Set();
const seenDoi = new Set();
const counts = new Map();

if (data.summaryMode !== 'llm') errors.push(`summaryMode is ${data.summaryMode}, expected llm`);
if (!Number.isFinite(data.shuffleSeed)) errors.push('shuffleSeed is missing');

for (const paper of data.papers || []) {
  if (seenId.has(paper.id)) errors.push(`duplicate id ${paper.id}`);
  seenId.add(paper.id);
  const doi = doiKey(paper.doi);
  if (doi) {
    if (seenDoi.has(doi)) errors.push(`duplicate doi ${doi}`);
    seenDoi.add(doi);
  }
  if (!paper.abstract || paper.abstract.length < 80) errors.push(`${paper.id}: abstract too short`);
  for (const problem of cardErrors(paper, paper)) errors.push(`${paper.id}: ${problem}`);
  for (const problem of studyErrors(paper.studyDetails, paper.abstract)) errors.push(`${paper.id}: ${problem}`);
  for (const problem of duplicateChipErrors(paper.studyDetails)) errors.push(`${paper.id}: ${problem}`);
  for (const problem of duplicateTagErrors(paper.tags)) errors.push(`${paper.id}: ${problem}`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(paper.slug || '')) errors.push(`${paper.id}: slug missing`);
  for (const problem of openAccessErrors(paper.openAccess)) errors.push(`${paper.id}: ${problem}`);
  for (const problem of practiceErrors(paper.openPractices, paper.abstract)) errors.push(`${paper.id}: ${problem}`);
  if (paper.summary !== paper.plainSummary) errors.push(`${paper.id}: summary does not match plainSummary`);
  counts.set(paper.journalId, (counts.get(paper.journalId) || 0) + 1);
}

const thin = thinSelection(data.papers || [], config.journals);
if (!thin.ok) errors.push(`thin dataset ${thin.total}; ${thin.short.join(', ')}`);

const buckets = { year: 0, recent: 0, classic: 0 };
for (const paper of data.papers || []) buckets[bucketOf(paper.published, data.asOf)] += 1;
if (!(buckets.year > 0 && buckets.recent > 0)) {
  errors.push(`buckets ${JSON.stringify(buckets)}`);
}
const ordered = orderPapers(data.papers || [], { asOf: data.asOf, seed: data.shuffleSeed });
const sequence = ordered.ordered.map((paper) => bucketOf(paper.published, data.asOf)).join(',');
if (!/^year(?:,year)*,recent(?:,recent)*(?:,classic(?:,classic)*)?$/.test(sequence)) {
  errors.push('papers do not order as year, then recent, then any older papers');
}
const listed = papersWithinYears(data.papers || [], data.asOf, MAX_YEARS);
const listedIds = new Set(listed.map((paper) => paper.id));

const seenSlug = new Set();
for (const paper of data.papers || []) {
  if (!paper.slug) continue;
  if (seenSlug.has(paper.slug)) errors.push(`duplicate slug ${paper.slug}`);
  seenSlug.add(paper.slug);
}

const publicDir = path.join(root, 'public');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
if (!indexHtml.includes(`rel="canonical" href="${SITE_URL}/"`)) errors.push('index.html canonical');
if (!indexHtml.includes(`rel="alternate" type="text/markdown" href="${SITE_URL}/index.md"`)) errors.push('index.html markdown alternate');
const llms = fs.existsSync(path.join(publicDir, 'llms.txt')) ? fs.readFileSync(path.join(publicDir, 'llms.txt'), 'utf8') : '';
const indexMd = fs.existsSync(path.join(publicDir, 'index.md')) ? fs.readFileSync(path.join(publicDir, 'index.md'), 'utf8') : '';
const sitemap = fs.existsSync(path.join(publicDir, 'sitemap.xml')) ? fs.readFileSync(path.join(publicDir, 'sitemap.xml'), 'utf8') : '';
const searchRaw = fs.existsSync(path.join(publicDir, 'search.json')) ? fs.readFileSync(path.join(publicDir, 'search.json'), 'utf8') : '';
if (!llms.includes(`${SITE_URL}/index.md`) || !llms.includes(`${SITE_URL}/search.json`)) errors.push('llms.txt links');
if (!sitemap.includes(`${SITE_URL}/`)) errors.push('sitemap');
let searchPapers = [];
try {
  searchPapers = JSON.parse(searchRaw).papers || [];
} catch {
  errors.push('search.json');
}
if (searchPapers.length !== listed.length) errors.push(`search.json count ${searchPapers.length}, expected ${listed.length}`);
const searchSlugs = new Set(searchPapers.map((paper) => paper.slug));
for (const paper of data.papers || []) {
  if (!paper.slug) continue;
  const mdPath = path.join(publicDir, 'papers', `${paper.slug}.md`);
  const pageUrl = `${SITE_URL}/papers/${paper.slug}.md`;
  const onSite = listedIds.has(paper.id);
  if (!onSite) {
    if (fs.existsSync(mdPath)) errors.push(`${paper.id}: markdown page for a paper older than five years`);
    if (indexMd.includes(pageUrl)) errors.push(`${paper.id}: index.md lists a paper older than five years`);
    if (llms.includes(pageUrl)) errors.push(`${paper.id}: llms.txt lists a paper older than five years`);
    if (sitemap.includes(pageUrl)) errors.push(`${paper.id}: sitemap lists a paper older than five years`);
    if (searchSlugs.has(paper.slug)) errors.push(`${paper.id}: search.json lists a paper older than five years`);
    continue;
  }
  if (!fs.existsSync(mdPath)) {
    errors.push(`${paper.id}: missing ${paper.slug}.md`);
    continue;
  }
  const markdown = fs.readFileSync(mdPath, 'utf8');
  if (!markdown.includes(paper.headline)) errors.push(`${paper.id}: markdown headline`);
  if (!markdown.includes('## Quick') || !markdown.includes('## Study details')) errors.push(`${paper.id}: markdown sections`);
  if (paper.doi && !markdown.includes(String(paper.doi).replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, ''))) {
    errors.push(`${paper.id}: markdown doi`);
  }
  if (!indexMd.includes(pageUrl)) errors.push(`${paper.id}: index.md link`);
  if (!llms.includes(pageUrl)) errors.push(`${paper.id}: llms.txt link`);
  if (!sitemap.includes(pageUrl)) errors.push(`${paper.id}: sitemap link`);
  if (!searchSlugs.has(paper.slug)) errors.push(`${paper.id}: search.json row`);
}

if (errors.length) {
  console.error(`INVALID ${errors.length}`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`OK ${data.papers.length} papers, shuffleSeed ${data.shuffleSeed}`);
for (const journal of config.journals) {
  console.log(`  ${journal.id}: ${counts.get(journal.id) || 0}`);
}
