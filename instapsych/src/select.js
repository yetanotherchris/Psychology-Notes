/**
 * Which papers to keep inside a date window.
 *
 * Asking OpenAlex for `limit + 8` works sorted by publication_date descending
 * only returns the newest edge of the window. A journal that publishes often
 * then fills "one to five years ago" with papers from the last few weeks of
 * that window. These helpers split the window into one slice per kept paper
 * and keep the newest paper in each slice.
 */
import { addDays, formatDay, utcDay } from './order.js';

/**
 * Split an inclusive date range into `slots` contiguous slices.
 * Every day from `from` through `to` belongs to exactly one slice.
 */
export function dateSlices(from, to, slots) {
  const start = utcDay(from);
  const end = utcDay(to);
  const count = Math.floor(Number(slots));
  if (!start || !end || end < start || count < 1) return [];
  const span = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  const slices = [];
  for (let index = 0; index < count; index += 1) {
    const offset = Math.floor((index * span) / count);
    const next = Math.floor(((index + 1) * span) / count);
    slices.push({
      from: formatDay(addDays(start, offset)),
      to: formatDay(addDays(start, next - 1)),
    });
  }
  return slices;
}

function byDateDesc(a, b) {
  const byDate = String(b.published).localeCompare(String(a.published));
  if (byDate !== 0) return byDate;
  return String(a.id || '').localeCompare(String(b.id || ''));
}

/**
 * Keep up to `limit` papers spread across [from, to].
 * The newest paper in each slice is kept. Dates after `to` join the last
 * slice when `openEnd` is set, because the last-year window has no upper
 * bound. Empty slices are filled from the newest papers still unused.
 * Papers before `from` are dropped.
 */
export function selectSpread(papers, limit, from, to, { openEnd = false } = {}) {
  const cap = Math.floor(Number(limit));
  if (cap <= 0) return [];
  const slices = dateSlices(from, to, cap);
  if (!slices.length) return [];
  const last = slices.length - 1;
  const groups = slices.map(() => []);
  for (const paper of papers || []) {
    const published = String(paper?.published || '').slice(0, 10);
    if (!published || published < slices[0].from) continue;
    let index = slices.findIndex((slice) => published >= slice.from && published <= slice.to);
    if (index < 0 && openEnd && published > slices[last].to) index = last;
    if (index < 0) continue;
    groups[index].push(paper);
  }
  for (const group of groups) group.sort(byDateDesc);
  const picked = [];
  const used = new Set();
  for (const group of groups) {
    const paper = group.find((item) => !used.has(item));
    if (!paper) continue;
    used.add(paper);
    picked.push(paper);
  }
  const rest = groups.flat().filter((paper) => !used.has(paper)).sort(byDateDesc);
  for (const paper of rest) {
    if (picked.length >= cap) break;
    used.add(paper);
    picked.push(paper);
  }
  return picked.sort(byDateDesc);
}

/**
 * The OpenAlex date filters for one refresh.
 * `year` and `recent` are one query per kept slot. The last year slice has
 * `to: null` so a paper dated after asOf is still eligible.
 * Papers older than five years are not requested.
 */
export function windowPlans(cutoffs, limits) {
  const year = dateSlices(cutoffs.yearFrom, cutoffs.asOf, limits.lastYear).map((slice, index, all) => ({
    from: slice.from,
    to: index === all.length - 1 ? null : slice.to,
  }));
  const recent = dateSlices(cutoffs.recentFrom, cutoffs.recentTo, limits.oneToFiveYears).map((slice) => ({
    from: slice.from,
    to: slice.to,
  }));
  return { year, recent };
}

/** The OpenAlex queries one journal refresh sends. No classics query. */
export function openAlexFilters(base, cutoffs, limits) {
  const plans = windowPlans(cutoffs, limits);
  const rows = [];
  for (const slice of plans.year) {
    const upper = slice.to ? `,to_publication_date:${slice.to}` : '';
    rows.push({
      window: 'year',
      filter: `${base},from_publication_date:${slice.from}${upper}`,
      sort: 'publication_date:desc',
    });
  }
  for (const slice of plans.recent) {
    rows.push({
      window: 'recent',
      filter: `${base},from_publication_date:${slice.from},to_publication_date:${slice.to}`,
      sort: 'publication_date:desc',
    });
  }
  return rows;
}
