/** Identity and window checks shared by the queue and merge scripts. */

import { bucketOf } from './order.js';

export function doiKey(doi) {
  return String(doi || '')
    .replace(/^https?:\/\/doi\.org\//i, '')
    .trim()
    .toLowerCase();
}

export function titleKey(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function identityKeys(paper) {
  const keys = [];
  if (paper?.id) keys.push(`id:${paper.id}`);
  const doi = doiKey(paper?.doi);
  if (doi) keys.push(`doi:${doi}`);
  const title = titleKey(paper?.title);
  if (title) keys.push(`title:${title}`);
  return keys;
}

export function indexByIdentity(papers = []) {
  const byKey = new Map();
  for (const paper of papers) {
    for (const key of identityKeys(paper)) {
      if (!byKey.has(key)) byKey.set(key, paper);
    }
  }
  return byKey;
}

export function hasSavedCard(paper) {
  return Boolean(
    paper
    && paper.summaryMode === 'llm'
    && paper.headline
    && paper.plainSummary
    && paper.quickSummary
    && Array.isArray(paper.quickPoints)
    && paper.quickPoints.length === 3
    && Array.isArray(paper.bullets)
    && paper.bullets.length >= 3
    && Array.isArray(paper.tags)
    && paper.tags.length >= 2,
  );
}

function blankCounts() {
  return { selected: 0, added: 0, removed: 0, needsRewrite: 0 };
}

function findIndexed(paper, byKey) {
  for (const key of identityKeys(paper)) {
    if (byKey.has(key)) return byKey.get(key);
  }
  return null;
}

/**
 * Compare a freshly selected window with the papers already on the site.
 * A paper matches if the OpenAlex id, the DOI, or the normalized title is already present.
 * A paper that already has a saved card is never treated as removed when it falls out of the window.
 * `unchanged` means nothing new to add, so a re-run must not commit.
 */
export function classifyRefresh(existingPapers = [], selectedPapers = []) {
  const existingByKey = indexByIdentity(existingPapers);

  const matchedExisting = new Set();
  const added = [];
  const needsRewrite = [];
  const perJournal = {};
  const touch = (id) => {
    if (!perJournal[id]) perJournal[id] = blankCounts();
    return perJournal[id];
  };

  for (const paper of selectedPapers) {
    const row = touch(paper.journalId || 'unknown');
    row.selected += 1;
    const prior = findIndexed(paper, existingByKey);
    if (!prior) {
      added.push(paper);
      needsRewrite.push(paper);
      row.added += 1;
      row.needsRewrite += 1;
      continue;
    }
    matchedExisting.add(prior);
    if (!hasSavedCard(prior)) {
      needsRewrite.push(paper);
      row.needsRewrite += 1;
    }
  }

  const removed = existingPapers.filter((paper) => !matchedExisting.has(paper) && !hasSavedCard(paper));
  for (const paper of removed) {
    touch(paper.journalId || 'unknown').removed += 1;
  }

  const unchanged = added.length === 0 && removed.length === 0 && needsRewrite.length === 0;
  return { unchanged, added, removed, needsRewrite, perJournal };
}

/**
 * Keep every existing paper that has a saved card, then append selected papers
 * that are not the same id, DOI, or title. Saved cards and abstracts stay.
 * Citation counts refresh from the selection when the paper was fetched again.
 */
export function accumulatePapers(existingPapers = [], selectedPapers = []) {
  const selectedByKey = indexByIdentity(selectedPapers);
  const used = new Set();
  const papers = [];
  const added = [];

  const claim = (paper) => {
    const keys = identityKeys(paper);
    if (keys.some((key) => used.has(key))) return false;
    for (const key of keys) used.add(key);
    return true;
  };

  for (const paper of existingPapers) {
    if (!hasSavedCard(paper) || !claim(paper)) continue;
    const fresh = findIndexed(paper, selectedByKey);
    const citedByCount = Number(fresh?.citedByCount);
    if (!fresh || !Number.isFinite(citedByCount) || citedByCount === paper.citedByCount) {
      papers.push(paper);
      continue;
    }
    papers.push({
      ...paper,
      citedByCount,
      citationSource: fresh.citationSource || paper.citationSource,
    });
  }

  for (const paper of selectedPapers) {
    if (!claim(paper)) continue;
    papers.push(paper);
    added.push(paper);
  }

  return { papers, added };
}

/** Same file order the feed already uses: journal, then year, recent, and classic. */
export function sortFeed(papers, { journals = [], asOf } = {}) {
  const journalOrder = new Map(journals.map((journal, index) => [journal.id, index]));
  const rank = { year: 0, recent: 1, classic: 2 };
  return papers.slice().sort((a, b) => {
    const ja = journalOrder.has(a.journalId) ? journalOrder.get(a.journalId) : 1000;
    const jb = journalOrder.has(b.journalId) ? journalOrder.get(b.journalId) : 1000;
    if (ja !== jb) return ja - jb;
    const ba = rank[bucketOf(a.published, asOf)] ?? 2;
    const bb = rank[bucketOf(b.published, asOf)] ?? 2;
    if (ba !== bb) return ba - bb;
    if (ba === 2) {
      const cites = (Number(b.citedByCount) || 0) - (Number(a.citedByCount) || 0);
      if (cites !== 0) return cites;
    }
    const byDate = String(b.published).localeCompare(String(a.published));
    if (byDate !== 0) return byDate;
    return String(a.id).localeCompare(String(b.id));
  });
}

export function windowCap(config) {
  const limits = config?.perJournal || {};
  return (limits.lastYear || 0) + (limits.oneToFiveYears || 0) + (limits.older || 0);
}

/** The feed refuses a refresh that drops under 100 papers or 8 in any journal. */
export function thinSelection(papers, journals, { minPerJournal = 8, minTotal = 100 } = {}) {
  const counts = new Map();
  for (const paper of papers) {
    counts.set(paper.journalId, (counts.get(paper.journalId) || 0) + 1);
  }
  const short = [];
  for (const journal of journals) {
    const count = counts.get(journal.id) || 0;
    if (count < minPerJournal) short.push(`${journal.id}=${count}`);
  }
  return {
    ok: papers.length >= minTotal && short.length === 0,
    total: papers.length,
    short,
  };
}
