/**
 * Refresh public/data/papers.json from OpenAlex and Crossref.
 *
 * OpenAlex supplies reconstructed abstracts and citation counts for every
 * journal in config/journals.json. Crossref supplies publisher abstracts
 * where the journal deposits them (several APA journals do not).
 *
 * Card copy uses a chat model when OPENAI_API_KEY, ANTHROPIC_API_KEY, or
 * GROQ_API_KEY is set. Otherwise each card gets an extractive fallback.
 * Papers that already have a plain-English rewrite keep it when no key is
 * set, so a later refresh does not wipe the seed. Pass --from-cache to
 * rebuild cards without refetching.
 *
 * `npm run queue` (`--queue`) only selects the window and writes
 * data/pending/. It does not call a model and does not edit papers.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { bucketCutoffs, bucketOf } from '../src/order.js';
import { selectSpread, windowPlans } from '../src/select.js';
import { abstractDisagreesWithTitle, decodeText, reconstructAbstract, stripJats } from '../src/text.js';
import { rewriteCard, detectProvider } from '../src/llm.js';
import { cleanAbstract } from '../src/summary.js';
import { accumulatePapers, classifyRefresh, hasSavedCard, identityKeys, indexByIdentity, sortFeed, thinSelection } from '../src/refresh.js';
import { openAccessRecord } from '../src/open-science.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configPath = path.join(root, 'config', 'journals.json');
const rawPath = path.join(root, 'data', 'raw-works.json');
const outPath = path.join(root, 'public', 'data', 'papers.json');

loadDotEnv(path.join(root, '.env'));

const mailto = process.env.OPENALEX_MAILTO || 'common-language@example.com';
const USER_AGENT = `CommonLanguage/0.1 (mailto:${mailto})`;
const SKIP_TITLE = /^(editorial|correction|erratum|corrigendum|retraction|expression of concern|in memoriam|acknowledgement|acknowledgment|letter to the editor)\b/i;
let printedOpenAlexNotice = false;

function loadExistingDocument() {
  try {
    return JSON.parse(fs.readFileSync(outPath, 'utf8'));
  } catch {
    return { papers: [] };
  }
}

function loadExistingPapers() {
  return loadExistingDocument().papers || [];
}

function loadDotEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getJson(url, { retries = 4 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
      });
      if (response.status === 429 || response.status >= 500) {
        const retryAfter = Number(response.headers.get('retry-after'));
        const wait = Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : 500 * 2 ** attempt;
        await sleep(wait);
        continue;
      }
      const text = await response.text();
      if (!response.ok) {
        throw new Error(`${response.status} ${text.slice(0, 280)}`);
      }
      return JSON.parse(text);
    } catch (error) {
      lastError = error;
      await sleep(400 * 2 ** attempt);
    }
  }
  throw lastError;
}

function doiKey(doi) {
  return String(doi || '')
    .replace(/^https?:\/\/doi\.org\//i, '')
    .trim()
    .toLowerCase();
}

function titleKey(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function openAlexUrl(filter, { perPage, sort }) {
  const params = new URLSearchParams({
    filter,
    'per-page': String(perPage),
    sort,
    select: [
      'id',
      'doi',
      'display_name',
      'publication_date',
      'publication_year',
      'type',
      'cited_by_count',
      'authorships',
      'primary_location',
      'abstract_inverted_index',
      'open_access',
      'best_oa_location',
    ].join(','),
    mailto,
  });
  if (process.env.OPENALEX_API_KEY) params.set('api_key', process.env.OPENALEX_API_KEY);
  return `https://api.openalex.org/works?${params}`;
}

async function resolveSources(journals) {
  const issns = journals.flatMap((journal) => journal.issn);
  const params = new URLSearchParams({
    filter: `issn:${issns.join('|')}`,
    'per-page': '50',
    select: 'id,display_name,issn,type',
    mailto,
  });
  if (process.env.OPENALEX_API_KEY) params.set('api_key', process.env.OPENALEX_API_KEY);
  const payload = await getJson(`https://api.openalex.org/sources?${params}`);
  const sources = payload.results || [];
  return journals.map((journal) => {
    const wanted = new Set(journal.issn.map((issn) => issn.toUpperCase()));
    const matches = sources.filter((source) =>
      (source.issn || []).some((issn) => wanted.has(String(issn).toUpperCase())),
    );
    if (matches.length !== 1) {
      const names = matches.map((source) => source.display_name).join(', ') || 'none';
      throw new Error(`Expected one OpenAlex source for ${journal.name}, found ${matches.length}: ${names}`);
    }
    return {
      ...journal,
      openAlexId: matches[0].id.replace('https://openalex.org/', ''),
    };
  });
}

function normalizeOpenAlex(work, journal) {
  const title = decodeText(work.display_name || '');
  if (title.length < 12 || SKIP_TITLE.test(title)) return null;
  const abstract = reconstructAbstract(work.abstract_inverted_index);
  if (abstract.length < 80) return null;
  if (/outgoing editorial team|\bthis editorial\b/i.test(abstract)) return null;
  const published = work.publication_date;
  if (!published) return null;
  const doi = doiKey(work.doi);
  const landing = work.primary_location?.landing_page_url || work.open_access?.oa_url || '';
  const url = doi ? `https://doi.org/${doi}` : landing;
  if (!url) return null;
  const authors = (work.authorships || [])
    .map((entry) => entry?.author?.display_name)
    .filter(Boolean)
    .slice(0, 20);
  const best = work.best_oa_location || {};
  const access = work.open_access || {};
  return {
    id: String(work.id || '').replace('https://openalex.org/', '') || doi,
    doi,
    url,
    title,
    authors,
    journalId: journal.id,
    journal: journal.name,
    published,
    year: Number(String(published).slice(0, 4)),
    citedByCount: Number(work.cited_by_count) || 0,
    citationSource: 'openalex',
    abstract,
    abstractSource: 'openalex',
    openAccess: openAccessRecord({
      is_oa: Boolean(access.is_oa),
      oa_status: access.oa_status,
      pdf_url: best.pdf_url || null,
      landing_page_url: best.landing_page_url || null,
      oa_url: access.oa_url || null,
    }),
  };
}

async function fetchOpenAlexWindow(journal, filter, perPage, sort) {
  const payload = await getJson(openAlexUrl(filter, { perPage, sort }));
  if (payload.error) throw new Error(payload.error);
  const notice = payload.meta?.notice;
  if (notice && !printedOpenAlexNotice) {
    printedOpenAlexNotice = true;
    console.log(`OpenAlex: ${notice.split('\n')[0]}`);
  }
  return (payload.results || [])
    .map((work) => normalizeOpenAlex(work, journal))
    .filter(Boolean);
}

function crossrefDate(item) {
  const parts = item.published?.['date-parts']?.[0]
    || item['published-online']?.['date-parts']?.[0]
    || item['published-print']?.['date-parts']?.[0]
    || item.issued?.['date-parts']?.[0];
  if (!parts || !parts[0]) return null;
  const [year, month = 1, day = 1] = parts;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function normalizeCrossref(item, journal) {
  const title = decodeText((item.title || [])[0] || '');
  if (title.length < 12 || SKIP_TITLE.test(title)) return null;
  const abstract = stripJats(item.abstract || '');
  if (abstract.length < 80) return null;
  const doi = doiKey(item.DOI);
  if (doi && abstractDisagreesWithTitle(title, abstract)) {
    console.warn(`Skipping crossref ${doi}: abstract language does not match the title`);
    return null;
  }
  const published = crossrefDate(item);
  if (!published) return null;
  if (!doi) return null;
  const authors = (item.author || [])
    .map((author) => [author.given, author.family].filter(Boolean).join(' '))
    .filter(Boolean)
    .slice(0, 20);
  return {
    id: `doi:${doi}`,
    doi,
    url: `https://doi.org/${doi}`,
    title,
    authors,
    journalId: journal.id,
    journal: journal.name,
    published,
    year: Number(published.slice(0, 4)),
    citedByCount: Number(item['is-referenced-by-count']) || 0,
    citationSource: 'crossref',
    abstract,
    abstractSource: 'crossref',
  };
}

async function fetchCrossref(journal, sort, rows) {
  const issn = journal.issn[0];
  const params = new URLSearchParams({
    filter: 'has-abstract:true',
    rows: String(rows),
    sort,
    order: 'desc',
    select: 'DOI,title,author,published,published-online,published-print,issued,abstract,URL,is-referenced-by-count,type',
    mailto,
  });
  const url = `https://api.crossref.org/journals/${encodeURIComponent(issn)}/works?${params}`;
  const payload = await getJson(url);
  const items = payload?.message?.items || [];
  return items
    .filter((item) => !item.type || item.type === 'journal-article')
    .map((item) => normalizeCrossref(item, journal))
    .filter(Boolean);
}

function takeUnique(papers, limit) {
  const seen = new Set();
  const kept = [];
  for (const paper of papers) {
    const key = paper.doi || titleKey(paper.title);
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(paper);
    if (kept.length >= limit) break;
  }
  return kept;
}

function savedPaper(paper, savedByKey) {
  if (!savedByKey) return null;
  for (const key of identityKeys(paper)) {
    if (savedByKey.has(key)) return savedByKey.get(key);
  }
  return null;
}

function overlayAbstract(paper, crossrefByDoi, savedByKey) {
  const saved = savedPaper(paper, savedByKey);
  if (saved && hasSavedCard(saved) && saved.abstract) {
    return {
      ...paper,
      abstract: saved.abstract,
      abstractSource: saved.abstractSource || paper.abstractSource,
    };
  }
  const mismatch = abstractDisagreesWithTitle(paper.title, paper.abstract);
  const extra = paper.doi ? crossrefByDoi.get(paper.doi) : null;
  const crossrefOk = Boolean(
    extra
    && extra.abstract.length >= 80
    && !abstractDisagreesWithTitle(paper.title, extra.abstract),
  );
  if (crossrefOk && (mismatch || extra.abstract.length >= paper.abstract.length * 0.7)) {
    return { ...paper, abstract: extra.abstract, abstractSource: 'crossref' };
  }
  if (mismatch) {
    console.warn(`Skipping ${paper.id}: abstract language does not match the title`);
    return null;
  }
  return paper;
}

async function citationCounts(dois) {
  const counts = new Map();
  const access = new Map();
  const unique = [...new Set(dois.filter(Boolean))];
  for (let i = 0; i < unique.length; i += 25) {
    const batch = unique.slice(i, i + 25);
    const filter = `doi:${batch.map((doi) => `https://doi.org/${doi}`).join('|')}`;
    const params = new URLSearchParams({
      filter,
      'per-page': '50',
      select: 'doi,cited_by_count,open_access,best_oa_location',
      mailto,
    });
    if (process.env.OPENALEX_API_KEY) params.set('api_key', process.env.OPENALEX_API_KEY);
    const payload = await getJson(`https://api.openalex.org/works?${params}`);
    for (const work of payload.results || []) {
      const key = doiKey(work.doi);
      counts.set(key, Number(work.cited_by_count) || 0);
      const best = work.best_oa_location || {};
      const row = work.open_access || {};
      access.set(key, openAccessRecord({
        is_oa: Boolean(row.is_oa),
        oa_status: row.oa_status,
        pdf_url: best.pdf_url || null,
        landing_page_url: best.landing_page_url || null,
        oa_url: row.oa_url || null,
      }));
    }
    await sleep(120);
  }
  return { counts, access };
}

async function fetchDatedWindow(journal, base, slices, limit, from, to, openEnd) {
  const collected = [];
  for (let index = 0; index < slices.length; index += 1) {
    const slice = slices[index];
    const upper = slice.to ? `,to_publication_date:${slice.to}` : '';
    const works = await fetchOpenAlexWindow(
      journal,
      `${base},from_publication_date:${slice.from}${upper}`,
      12,
      'publication_date:desc',
    );
    collected.push(...works);
    if (index < slices.length - 1) await sleep(40);
  }
  const unique = takeUnique(
    collected.sort((a, b) => String(b.published).localeCompare(String(a.published)) || String(a.id).localeCompare(String(b.id))),
    collected.length || 1,
  );
  return selectSpread(unique, limit, from, to, { openEnd });
}

async function fetchJournal(journal, cutoffs, limits, savedByKey) {
  const source = journal.openAlexId;
  const base = `primary_location.source.id:${source},has_abstract:true,type:article|review`;
  const plans = windowPlans(cutoffs, limits);
  const [yearWorks, recentWorks, classicWorks] = await Promise.all([
    fetchDatedWindow(
      journal,
      base,
      plans.year,
      limits.lastYear,
      cutoffs.yearFrom,
      cutoffs.asOf,
      true,
    ),
    fetchDatedWindow(
      journal,
      base,
      plans.recent,
      limits.oneToFiveYears,
      cutoffs.recentFrom,
      cutoffs.recentTo,
      false,
    ),
    fetchOpenAlexWindow(
      journal,
      `${base},to_publication_date:${cutoffs.classicTo}`,
      Math.max(limits.older + 6, 8),
      'cited_by_count:desc',
    ),
  ]);

  await sleep(150);
  let crossrefWorks = [];
  try {
    const recent = await fetchCrossref(journal, 'published', 40);
    await sleep(200);
    const cited = recent.length
      ? await fetchCrossref(journal, 'is-referenced-by-count', 20)
      : [];
    crossrefWorks = [...recent, ...cited];
  } catch (error) {
    console.warn(`Crossref skipped for ${journal.name}: ${error.message}`);
  }
  await sleep(150);

  const crossrefByDoi = new Map();
  for (const paper of crossrefWorks) {
    if (!crossrefByDoi.has(paper.doi)) crossrefByDoi.set(paper.doi, paper);
  }

  const byDateDesc = (a, b) => String(b.published).localeCompare(String(a.published));
  const byCites = (a, b) => b.citedByCount - a.citedByCount || byDateDesc(a, b);
  const keepAbstract = (paper) => overlayAbstract(paper, crossrefByDoi, savedByKey);
  const buckets = {
    year: yearWorks.map(keepAbstract).filter(Boolean),
    recent: recentWorks.map(keepAbstract).filter(Boolean),
    classic: takeUnique(
      classicWorks.map(keepAbstract).filter(Boolean).sort(byCites),
      limits.older,
    ),
  };

  const have = new Set(
    [...buckets.year, ...buckets.recent, ...buckets.classic].map((paper) => paper.doi || titleKey(paper.title)),
  );
  const additions = [];
  for (const paper of crossrefWorks) {
    const key = paper.doi || titleKey(paper.title);
    if (have.has(key)) continue;
    const bucket = bucketOf(paper.published, cutoffs.asOf);
    const limit = bucket === 'year'
      ? limits.lastYear
      : bucket === 'recent'
        ? limits.oneToFiveYears
        : limits.older;
    if (buckets[bucket].length >= limit) continue;
    buckets[bucket].push(paper);
    have.add(key);
    additions.push(paper);
  }

  if (additions.length) {
    const { counts, access } = await citationCounts(additions.map((paper) => paper.doi));
    for (const paper of additions) {
      if (counts.has(paper.doi)) {
        paper.citedByCount = counts.get(paper.doi);
        paper.citationSource = 'openalex';
      }
      if (access.has(paper.doi)) paper.openAccess = access.get(paper.doi);
    }
  }

  const papers = [...buckets.year, ...buckets.recent, ...buckets.classic];
  const fromCrossref = papers.filter((paper) => paper.abstractSource === 'crossref').length;
  console.log(
    `${journal.shortName}: year ${buckets.year.length}, recent ${buckets.recent.length}, older ${buckets.classic.length}, crossref abstracts ${fromCrossref}`,
  );
  return papers;
}

async function mapPool(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const current = next;
      next += 1;
      results[current] = await fn(items[current], current);
    }
  }
  const workers = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return results;
}

function publicJournal(journal) {
  return {
    id: journal.id,
    name: journal.name,
    shortName: journal.shortName,
    issn: journal.issn,
    color: journal.color,
  };
}

function bibliographic(paper) {
  const abstract = cleanAbstract(paper.abstract);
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
    abstract: abstract.length >= 80 ? abstract : paper.abstract,
    abstractSource: paper.abstractSource,
    openAccess: paper.openAccess || null,
  };
}

function writeQueue(raw, config) {
  const existing = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, 'utf8')) : { papers: [] };
  const selected = raw.papers.map(bibliographic);
  const seen = new Set();
  for (const paper of selected) {
    if (seen.has(paper.id)) {
      console.error(`Duplicate id in the selection: ${paper.id}`);
      process.exit(1);
    }
    seen.add(paper.id);
  }
  const report = classifyRefresh(existing.papers || [], selected);
  const thin = thinSelection(selected, config.journals);
  const pending = path.join(root, 'data', 'pending');
  fs.mkdirSync(pending, { recursive: true });
  const selection = {
    asOf: raw.asOf,
    fetchedAt: raw.fetchedAt || new Date().toISOString(),
    journals: (raw.journals || config.journals).map(publicJournal),
    papers: selected,
  };
  const summary = {
    asOf: selection.asOf,
    unchanged: report.unchanged && thin.ok,
    thin,
    added: report.added.map((paper) => ({ id: paper.id, doi: paper.doi, journalId: paper.journalId, title: paper.title })),
    removed: report.removed.map((paper) => ({ id: paper.id, doi: paper.doi, journalId: paper.journalId, title: paper.title })),
    needsRewrite: report.needsRewrite.map((paper) => paper.id),
    perJournal: report.perJournal,
  };
  fs.writeFileSync(path.join(pending, 'selection.json'), `${JSON.stringify(selection, null, 2)}\n`);
  fs.writeFileSync(path.join(pending, 'needs-rewrite.json'), `${JSON.stringify(report.needsRewrite, null, 2)}\n`);
  fs.writeFileSync(path.join(pending, 'report.json'), `${JSON.stringify(summary, null, 2)}\n`);
  console.log(JSON.stringify(summary, null, 2));
  if (!thin.ok) {
    console.error(`THIN_SELECTION ${thin.total} papers. Short journals: ${thin.short.join(', ') || 'none'}`);
    process.exit(1);
  }
  if (report.unchanged) console.log('NO_CHANGES');
  else if (report.needsRewrite.length) console.log(`NEEDS_REWRITE ${report.needsRewrite.length}`);
  else console.log('READY_TO_MERGE');
}

async function main() {
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const limits = config.perJournal;
  const fromCache = process.argv.includes('--from-cache');
  let raw;

  if (fromCache) {
    raw = JSON.parse(fs.readFileSync(rawPath, 'utf8'));
    console.log(`Loaded ${raw.papers.length} papers from cache`);
  } else {
    const asOf = new Date();
    const cutoffs = bucketCutoffs(asOf);
    console.log(`Windows as of ${cutoffs.asOf}: year from ${cutoffs.yearFrom}, recent ${cutoffs.recentFrom} to ${cutoffs.recentTo}, older through ${cutoffs.classicTo}`);
    const journals = await resolveSources(config.journals);
    const savedByKey = indexByIdentity(loadExistingPapers());
    const groups = [];
    for (const journal of journals) {
      groups.push(await fetchJournal(journal, cutoffs, limits, savedByKey));
    }
    const papers = groups.flat();
    raw = {
      fetchedAt: new Date().toISOString(),
      asOf: cutoffs.asOf,
      journals: journals.map(({ openAlexId, ...journal }) => ({ ...journal, openAlexId })),
      papers,
    };
    fs.mkdirSync(path.dirname(rawPath), { recursive: true });
    fs.writeFileSync(rawPath, JSON.stringify(raw));
  }

  if (process.argv.includes('--queue')) {
    writeQueue(raw, config);
    return;
  }

  let provider = null;
  try {
    provider = detectProvider(process.env);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
  if (!provider && process.env.SUMMARY_PROVIDER && !['none', 'extractive', 'off'].includes(process.env.SUMMARY_PROVIDER)) {
    console.warn(`SUMMARY_PROVIDER=${process.env.SUMMARY_PROVIDER} but no matching API key. Using extractive summaries.`);
  }
  console.log(provider ? `Rewriting cards with ${provider}` : 'No summarizer key. Keeping saved rewrites, and using extractive cards for new papers.');

  const existingDoc = loadExistingDocument();
  const prior = new Map();
  for (const paper of existingDoc.papers || []) {
    if (paper.summaryMode === 'llm' && paper.headline && paper.plainSummary && paper.quickSummary && paper.quickPoints?.length === 3) {
      prior.set(paper.id, paper);
    }
  }

  const summarized = await mapPool(raw.papers, provider ? 4 : 8, async (paper) => {
    let card = await rewriteCard({
      title: paper.title,
      abstract: paper.abstract,
    });
    const saved = prior.get(paper.id);
    if (card.summaryMode !== 'llm' && saved) {
      card = {
        headline: saved.headline,
        plainSummary: saved.plainSummary,
        bullets: saved.bullets,
        quickSummary: saved.quickSummary,
        quickPoints: saved.quickPoints,
        tags: saved.tags,
        summaryMode: 'llm',
        provider: saved.summaryProvider || 'llm',
      };
    }
    return {
      ...paper,
      headline: card.headline,
      plainSummary: card.plainSummary,
      bullets: card.bullets,
      quickSummary: card.quickSummary,
      quickPoints: card.quickPoints,
      tags: card.tags,
      summary: card.plainSummary,
      summaryMode: card.summaryMode,
      summaryProvider: card.provider,
    };
  });

  const fetched = summarized.filter(Boolean);
  const thin = thinSelection(fetched, config.journals);
  if (!thin.ok) {
    console.error(`Refusing to write a thin dataset: ${thin.total} papers. Short journals: ${thin.short.join(', ') || 'none'}`);
    process.exit(1);
  }
  const mapped = fetched.map((paper) => {
    const abstract = cleanAbstract(paper.abstract);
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
      abstract: abstract.length >= 80 ? abstract : paper.abstract,
      abstractSource: paper.abstractSource,
      headline: paper.headline,
      plainSummary: paper.plainSummary,
      bullets: paper.bullets,
      quickSummary: paper.quickSummary,
      quickPoints: paper.quickPoints,
      tags: paper.tags,
      summary: paper.summary,
      summaryMode: paper.summaryMode,
      summaryProvider: paper.summaryProvider,
    };
  });
  const existingPapers = existingDoc.papers || [];
  const accumulated = accumulatePapers(existingPapers, mapped);
  if (accumulated.papers.length < existingPapers.length) {
    console.error(`Refusing to shrink the feed from ${existingPapers.length} to ${accumulated.papers.length}`);
    process.exit(1);
  }
  const journals = (raw.journals || config.journals).map((journal) => ({
    id: journal.id,
    name: journal.name,
    shortName: journal.shortName,
    issn: journal.issn,
    color: journal.color,
  }));
  const feedPapers = sortFeed(accumulated.papers, { journals, asOf: raw.asOf });
  const modes = new Set(feedPapers.map((paper) => paper.summaryMode));
  const summaryMode = modes.size === 1 ? [...modes][0] : 'mixed';
  const providers = new Set(feedPapers.map((paper) => paper.summaryProvider).filter(Boolean));
  const payload = {
    generatedAt: new Date().toISOString(),
    asOf: raw.asOf,
    shuffleSeed: existingDoc.shuffleSeed || crypto.randomInt(1, 2 ** 31 - 1),
    summaryMode,
    summaryProvider: providers.size === 1 ? [...providers][0] : (provider || existingDoc.summaryProvider || null),
    journals,
    papers: feedPapers,
  };

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`);
  const crossrefAbstracts = payload.papers.filter((paper) => paper.abstractSource === 'crossref').length;
  console.log(`Wrote ${payload.papers.length} papers to ${path.relative(root, outPath)}`);
  console.log(`Abstracts from Crossref: ${crossrefAbstracts}. Abstracts from OpenAlex: ${payload.papers.length - crossrefAbstracts}.`);
  console.log('Sample summaries:');
  for (const paper of payload.papers.filter((_, index) => index % 17 === 0).slice(0, 6)) {
    console.log(`- [${paper.journal}] ${paper.headline}`);
    console.log(`  ${paper.plainSummary}\n`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
