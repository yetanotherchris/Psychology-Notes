import { MAX_YEARS, MIN_VISIBLE, RECENT_YEARS, papersWithinYears } from './order.js';
import { matchesQuery } from './search.js';

/** How many cards mount at once. The next batch is the same size. */
export const PAGE_SIZE = 24;

export function filterPapers(papers, {
  journalId = '',
  tag = '',
  openAccess = false,
  openData = false,
  preregistered = false,
  query = '',
} = {}) {
  return papers.filter((paper) => {
    if (journalId && paper.journalId !== journalId) return false;
    if (tag && !(paper.tags || []).includes(tag)) return false;
    if (openAccess && !paper.openAccess?.isOa) return false;
    if (openData && !paper.openPractices?.openData) return false;
    if (preregistered && !paper.openPractices?.preregistered) return false;
    if (!matchesQuery(paper, query)) return false;
    return true;
  });
}

/**
 * Papers the page may show. Start with the last two years of `asOf`.
 * If the active filters leave fewer than 20, use the last five years.
 * Papers older than five years are never included.
 */
export function visiblePapers(papers, {
  asOf,
  minCount = MIN_VISIBLE,
  ...criteria
} = {}) {
  const recent = filterPapers(papersWithinYears(papers, asOf, RECENT_YEARS), criteria);
  if (recent.length >= minCount) return { papers: recent, years: RECENT_YEARS };
  return {
    papers: filterPapers(papersWithinYears(papers, asOf, MAX_YEARS), criteria),
    years: MAX_YEARS,
  };
}

/** First page, or the next batch, never past the end of the filtered list. */
export function nextShown(shown, total, pageSize = PAGE_SIZE) {
  const count = Math.max(0, total);
  const current = Math.max(0, Math.min(shown, count));
  if (current >= count) return count;
  return Math.min(count, current + pageSize);
}

export function pageSlice(items, shown) {
  return items.slice(0, Math.max(0, shown));
}
