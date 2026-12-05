/** Identity and window checks shared by the queue and merge scripts. */

export function doiKey(doi) {
  return String(doi || '')
    .replace(/^https?:\/\/doi\.org\//i, '')
    .trim()
    .toLowerCase();
}

export function identityKeys(paper) {
  const keys = [];
  if (paper?.id) keys.push(`id:${paper.id}`);
  const doi = doiKey(paper?.doi);
  if (doi) keys.push(`doi:${doi}`);
  return keys;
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

/**
 * Compare a freshly selected window with the papers already on the site.
 * A paper matches if the OpenAlex id or the DOI is already present.
 * `unchanged` means the same set, so a re-run must not commit.
 */
export function classifyRefresh(existingPapers = [], selectedPapers = []) {
  const existingByKey = new Map();
  for (const paper of existingPapers) {
    for (const key of identityKeys(paper)) {
      if (!existingByKey.has(key)) existingByKey.set(key, paper);
    }
  }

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
    let prior = null;
    for (const key of identityKeys(paper)) {
      if (existingByKey.has(key)) {
        prior = existingByKey.get(key);
        break;
      }
    }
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

  const removed = existingPapers.filter((paper) => !matchedExisting.has(paper));
  for (const paper of removed) {
    touch(paper.journalId || 'unknown').removed += 1;
  }

  const unchanged = added.length === 0 && removed.length === 0 && needsRewrite.length === 0;
  return { unchanged, added, removed, needsRewrite, perJournal };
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
