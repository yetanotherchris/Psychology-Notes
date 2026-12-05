const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const DATE_RANGES = [
  { id: 'week', label: 'Past week' },
  { id: 'month', label: 'Past month' },
  { id: '3m', label: 'Past 3 months' },
  { id: 'year', label: 'Past year' },
];

const RANGE_IDS = new Set(DATE_RANGES.map((item) => item.id));

export function parseISODate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day, iso: `${match[1]}-${match[2]}-${match[3]}` };
}

export function shiftISO(iso, { days = 0, months = 0, years = 0 } = {}) {
  const parsed = parseISODate(iso);
  if (!parsed) return '';
  const date = new Date(Date.UTC(parsed.year + years, parsed.month - 1 + months, parsed.day + days));
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function rangeStart(rangeId, asOf) {
  if (rangeId === 'week') return shiftISO(asOf, { days: -6 });
  if (rangeId === 'month') return shiftISO(asOf, { months: -1 });
  if (rangeId === '3m') return shiftISO(asOf, { months: -3 });
  if (rangeId === 'year') return shiftISO(asOf, { years: -1 });
  return '';
}

export function matchesDate(paper, { range = '', year = '', month = '', asOf = '' } = {}) {
  const parsed = parseISODate(paper?.published);
  if (range) {
    if (!RANGE_IDS.has(range) || !parsed || !asOf) return false;
    const start = rangeStart(range, asOf);
    return parsed.iso >= start && parsed.iso <= asOf;
  }
  if (year) {
    if (!parsed || parsed.year !== Number(year)) return false;
    if (month && parsed.month !== Number(month)) return false;
  }
  return true;
}

export function monthLabel(month) {
  return MONTHS[Number(month) - 1] || '';
}

/** Counts for ranges, years, and months. The caller passes papers that already match every other filter. */
export function dateFacets(papers, asOf) {
  const ranges = Object.fromEntries(DATE_RANGES.map((item) => [item.id, 0]));
  const byYear = new Map();
  for (const paper of papers) {
    const parsed = parseISODate(paper.published);
    if (!parsed) continue;
    for (const item of DATE_RANGES) {
      if (matchesDate(paper, { range: item.id, asOf })) ranges[item.id] += 1;
    }
    if (!byYear.has(parsed.year)) byYear.set(parsed.year, new Map());
    const months = byYear.get(parsed.year);
    months.set(parsed.month, (months.get(parsed.month) || 0) + 1);
  }
  const years = [...byYear.keys()].sort((a, b) => b - a).map((year) => {
    const months = byYear.get(year);
    const monthList = [...months.keys()].sort((a, b) => b - a).map((month) => ({
      month,
      label: monthLabel(month),
      count: months.get(month),
    }));
    return {
      year,
      count: monthList.reduce((sum, item) => sum + item.count, 0),
      months: monthList,
    };
  });
  return { ranges, years };
}
