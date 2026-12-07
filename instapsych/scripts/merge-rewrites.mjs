/**
 * Build public/data/papers.json from data/pending/selection.json.
 *
 * Every paper that already has a saved card stays. Newly selected papers are appended.
 * Cards already on the site are kept when the OpenAlex id, DOI, or title matches,
 * and their abstracts win over freshly fetched text. Citation counts may refresh.
 * Papers that still need a card are read from data/rewrites/*.json.
 * If nothing new is selected, the file is left untouched.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { generateAgentDocs } from './generate-agent-docs.mjs';
import { cardErrors } from '../src/rewrite.js';
import { accumulatePapers, classifyRefresh, doiKey, hasSavedCard, identityKeys, sortFeed, thinSelection } from '../src/refresh.js';
import { assignSlugs } from '../src/slug.js';
import { normalizeStudyDetails } from '../src/study.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const papersPath = path.join(root, 'public', 'data', 'papers.json');
const selectionPath = path.join(root, 'data', 'pending', 'selection.json');
const configPath = path.join(root, 'config', 'journals.json');
const rewriteDir = path.join(root, 'data', 'rewrites');

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function loadRewrites() {
  if (!fs.existsSync(rewriteDir)) return [];
  const cards = [];
  for (const name of fs.readdirSync(rewriteDir).filter((item) => item.endsWith('.json')).sort()) {
    const payload = readJson(path.join(rewriteDir, name));
    const list = Array.isArray(payload) ? payload : [payload];
    for (const card of list) cards.push(card);
  }
  return cards;
}

function indexExisting(papers) {
  const byKey = new Map();
  for (const paper of papers) {
    for (const key of identityKeys(paper)) {
      if (!byKey.has(key)) byKey.set(key, paper);
    }
  }
  return byKey;
}

function indexRewrites(cards) {
  const byId = new Map();
  const byDoi = new Map();
  for (const card of cards) {
    if (card?.id) byId.set(String(card.id), card);
    const doi = doiKey(card?.doi);
    if (doi) byDoi.set(doi, card);
  }
  return { byId, byDoi };
}

function findPrior(paper, existingByKey) {
  for (const key of identityKeys(paper)) {
    if (existingByKey.has(key)) return existingByKey.get(key);
  }
  return null;
}

function findRewrite(paper, rewrites) {
  if (rewrites.byId.has(String(paper.id))) return rewrites.byId.get(String(paper.id));
  const doi = doiKey(paper.doi);
  if (doi && rewrites.byDoi.has(doi)) return rewrites.byDoi.get(doi);
  return null;
}

function withCard(paper, card, provider) {
  const headline = String(card.headline).replace(/\s+/g, ' ').trim();
  const plainSummary = String(card.plainSummary).replace(/\s+/g, ' ').trim();
  const bullets = card.bullets.map((item) => String(item).replace(/\s+/g, ' ').trim());
  const tags = [...new Set(card.tags.map((tag) => String(tag).trim().toLowerCase()))];
  return {
    id: paper.id,
    doi: paper.doi,
    url: paper.url,
    title: paper.title,
    authors: paper.authors,
    journalId: paper.journalId,
    journal: paper.journal,
    published: paper.published,
    year: paper.year,
    citedByCount: paper.citedByCount,
    citationSource: paper.citationSource,
    abstract: paper.abstract,
    abstractSource: paper.abstractSource,
    headline,
    plainSummary,
    bullets,
    tags,
    quickSummary: String(card.quickSummary).replace(/\s+/g, ' ').trim(),
    quickPoints: card.quickPoints.map((item) => String(item).replace(/\s+/g, ' ').trim()),
    openAccess: card.openAccess || paper.openAccess || null,
    openPractices: card.openPractices || paper.openPractices || null,
    studyDetails: normalizeStudyDetails(card.studyDetails || paper.studyDetails || null),
    summary: plainSummary,
    summaryMode: 'llm',
    summaryProvider: provider,
  };
}

function main() {
  if (!fs.existsSync(selectionPath)) {
    console.error('Missing data/pending/selection.json. Run npm run queue first.');
    process.exit(1);
  }
  const selection = readJson(selectionPath);
  const existing = fs.existsSync(papersPath) ? readJson(papersPath) : { papers: [], journals: [] };
  const config = readJson(configPath);
  const report = classifyRefresh(existing.papers || [], selection.papers || []);
  if (report.unchanged) {
    generateAgentDocs();
    console.log('NO_CHANGES');
    process.exit(0);
  }

  const thin = thinSelection(selection.papers || [], config.journals);
  if (!thin.ok) {
    console.error(`Refusing a thin dataset: ${thin.total} papers. Short journals: ${thin.short.join(', ') || 'none'}`);
    process.exit(1);
  }

  const existingPapers = existing.papers || [];
  const accumulated = accumulatePapers(existingPapers, selection.papers || []);
  if (accumulated.papers.length < existingPapers.length) {
    console.error(`Refusing to shrink the feed from ${existingPapers.length} to ${accumulated.papers.length}`);
    process.exit(1);
  }

  const existingByKey = indexExisting(existingPapers);
  const rewrites = indexRewrites(loadRewrites());
  const papers = [];
  const failures = [];

  for (const paper of accumulated.papers) {
    const prior = findPrior(paper, existingByKey);
    const priorOk = hasSavedCard(prior);
    if (priorOk) {
      papers.push(paper);
      continue;
    }
    const card = findRewrite(paper, rewrites);
    if (!card) {
      failures.push(`${paper.id}: no rewrite in data/rewrites and no saved card`);
      continue;
    }
    const errors = cardErrors(card, paper, { phrase: true });
    if (errors.length) {
      failures.push(`${paper.id}: ${errors.join('; ')}`);
      continue;
    }
    papers.push(withCard(paper, card, 'agent'));
  }

  if (failures.length) {
    console.error(`Refusing to write ${papersPath}`);
    for (const failure of failures) console.error(`- ${failure}`);
    process.exit(1);
  }
  if (papers.length < existingPapers.length) {
    console.error(`Refusing to shrink the feed from ${existingPapers.length} to ${papers.length}`);
    process.exit(1);
  }

  const providers = new Set(papers.map((paper) => paper.summaryProvider));
  const payload = {
    generatedAt: new Date().toISOString(),
    asOf: selection.asOf,
    shuffleSeed: existing.shuffleSeed || crypto.randomInt(1, 2 ** 31 - 1),
    summaryMode: 'llm',
    summaryProvider: providers.size === 1 ? [...providers][0] : 'mixed',
    journals: selection.journals,
    papers: assignSlugs(sortFeed(papers, { journals: selection.journals || config.journals, asOf: selection.asOf || existing.asOf })),
  };
  fs.mkdirSync(path.dirname(papersPath), { recursive: true });
  fs.writeFileSync(papersPath, `${JSON.stringify(payload, null, 2)}\n`);
  generateAgentDocs();
  console.log(`WROTE ${papers.length} papers`);
  console.log(`Added ${report.added.length}. Removed ${report.removed.length}. Rewrote ${report.needsRewrite.length}.`);
  console.log(`shuffleSeed ${payload.shuffleSeed}`);
}

main();
