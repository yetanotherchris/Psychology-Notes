/**
 * Stored-file order (`papers.json`) via `orderPapers`:
 * 1. Published in the last year, newest first.
 * 2. Published one to five years ago, newest first.
 * 3. Older than five years, in a seeded shuffle. Citation count is the
 *    interest weight (square root, so a widely cited paper tends to rise
 *    without locking the list into a citation ranking).
 *
 * Agent files list only the first two groups. The on-page feed uses
 * `sortVisible` on the active pool: the last two years of `asOf`, or the
 * last five when filters leave fewer than `MIN_VISIBLE` papers. Papers
 * older than five years stay in the file and are not shown.
 */

/** Default on-page window, in years before `asOf`. */
export const RECENT_YEARS = 2;
/** Widest window the page or the agent files will list. */
export const MAX_YEARS = 5;
/** Widen from two years to five when the filtered pool is smaller than this. */
export const MIN_VISIBLE = 20;

export function utcDay(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return new Date(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()));
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ''));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function addYears(date, delta) {
  const year = date.getUTCFullYear() + delta;
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const shifted = new Date(Date.UTC(year, month, day));
  if (shifted.getUTCMonth() !== month) {
    return new Date(Date.UTC(year, month + 1, 0));
  }
  return shifted;
}

export function addDays(date, delta) {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + delta);
  return next;
}

export function formatDay(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function bucketCutoffs(asOf) {
  const day = utcDay(asOf);
  if (!day) throw new Error(`Invalid asOf date: ${asOf}`);
  const oneYearAgo = addYears(day, -1);
  const fiveYearsAgo = addYears(day, -5);
  return {
    asOf: formatDay(day),
    yearFrom: formatDay(oneYearAgo),
    recentFrom: formatDay(fiveYearsAgo),
    recentTo: formatDay(addDays(oneYearAgo, -1)),
    classicTo: formatDay(addDays(fiveYearsAgo, -1)),
  };
}

export function bucketOf(published, asOf) {
  const publishedDay = utcDay(published);
  if (!publishedDay) return 'classic';
  const cutoffs = bucketCutoffs(asOf);
  if (publishedDay >= utcDay(cutoffs.yearFrom)) return 'year';
  if (publishedDay >= utcDay(cutoffs.recentFrom)) return 'recent';
  return 'classic';
}

/** True when `published` falls on `asOf` minus `years`, or any later day. */
export function withinYears(published, asOf, years) {
  const publishedDay = utcDay(published);
  const day = utcDay(asOf);
  const span = Number(years);
  if (!publishedDay || !day || !Number.isFinite(span)) return false;
  return publishedDay >= addYears(day, -span);
}

export function papersWithinYears(papers, asOf, years) {
  return (papers || []).filter((paper) => withinYears(paper.published, asOf, years));
}

export function mulberry32(seed) {
  let state = seed >>> 0;
  return function rng() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  let hash = 2166136261;
  const value = String(text);
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Square-root citation weight. A paper with 0 citations still has weight 1. */
export function interestWeight(citedByCount) {
  const cites = Math.max(0, Number(citedByCount) || 0);
  return Math.sqrt(cites) + 1;
}

/**
 * Efraimidis–Spirakis weighted random order.
 * key = U ^ (1 / weight), sorted high to low.
 */
export function weightedShuffle(papers, rng) {
  return papers
    .map((paper, index) => {
      const weight = interestWeight(paper.citedByCount);
      const roll = Math.min(1 - 1e-12, Math.max(1e-12, rng()));
      const key = roll ** (1 / weight);
      return { paper, key, index };
    })
    .sort((a, b) => b.key - a.key || a.index - b.index)
    .map((row) => row.paper);
}

function byDateDesc(a, b) {
  const byDate = String(b.published).localeCompare(String(a.published));
  if (byDate !== 0) return byDate;
  return String(a.id).localeCompare(String(b.id));
}

export function orderPapers(papers, { asOf, seed } = {}) {
  const year = [];
  const recent = [];
  const classic = [];
  for (const paper of papers) {
    const bucket = bucketOf(paper.published, asOf);
    if (bucket === 'year') year.push(paper);
    else if (bucket === 'recent') recent.push(paper);
    else classic.push(paper);
  }
  year.sort(byDateDesc);
  recent.sort(byDateDesc);
  const numericSeed = typeof seed === 'number' && Number.isFinite(seed)
    ? seed
    : hashSeed(seed ?? asOf ?? 'classics');
  const shuffled = weightedShuffle(classic, mulberry32(numericSeed));
  return {
    year,
    recent,
    classic: shuffled,
    ordered: [...year, ...recent, ...shuffled],
  };
}

/** `latest` when the URL asks for it. Anything else, including a missing param, is Random. */
export function feedSort(value) {
  return value === 'latest' ? 'latest' : 'random';
}

/** Newest publication date first. Same-day papers break ties by id. */
export function latestPapers(papers) {
  return papers.slice().sort(byDateDesc);
}

function numericSeed(seed) {
  return typeof seed === 'number' && Number.isFinite(seed)
    ? seed >>> 0
    : hashSeed(seed ?? 'visit');
}

/** Fisher–Yates. Same seed, same order. A new seed is a new shuffle. */
export function randomPapers(papers, seed) {
  const rng = mulberry32(numericSeed(seed));
  const copy = papers.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const swap = copy[i];
    copy[i] = copy[j];
    copy[j] = swap;
  }
  return copy;
}

/** Rank of each id after one shuffle. Filtering by this map keeps the visit order. */
export function randomRanks(papers, seed) {
  return new Map(randomPapers(papers, seed).map((paper, index) => [paper.id, index]));
}

/**
 * On-page order. Random with `ranks` (from the full feed) stays put when
 * other filters change. Random with `seed` shuffles `papers` themselves.
 * Latest ignores both and sorts every paper by publication date.
 */
export function sortVisible(papers, { mode = 'random', seed, ranks } = {}) {
  if (feedSort(mode) === 'latest') return latestPapers(papers);
  if (ranks instanceof Map) {
    return papers.slice().sort((a, b) => {
      const ai = ranks.has(a.id) ? ranks.get(a.id) : Number.MAX_SAFE_INTEGER;
      const bi = ranks.has(b.id) ? ranks.get(b.id) : Number.MAX_SAFE_INTEGER;
      if (ai !== bi) return ai - bi;
      return String(a.id).localeCompare(String(b.id));
    });
  }
  return randomPapers(papers, seed);
}
