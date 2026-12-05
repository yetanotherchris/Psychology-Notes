import { DATE_RANGES } from './date.js';
import { bucketOf } from './order.js';
import { SITE_NAME, siteUrl } from './site.js';
import { studyChipParts } from './study.js';
import {
  escapeHtml,
  formatAuthors,
  formatCitations,
  formatIssueDate,
  formatTitle,
  safeColor,
} from './format.js';

const CHIP = [
  'shrink-0 rounded-full border px-3 py-1 text-sm',
  'border-zinc-300 bg-white text-zinc-700',
  'aria-pressed:border-zinc-900 aria-pressed:bg-zinc-900 aria-pressed:text-white',
  'dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-200',
  'dark:aria-pressed:border-zinc-100 dark:aria-pressed:bg-zinc-100 dark:aria-pressed:text-zinc-900',
].join(' ');

const TAB = [
  'shrink-0 rounded-md border px-2.5 py-1 text-xs',
  'border-zinc-300 bg-transparent text-zinc-700',
  'aria-pressed:border-zinc-500 aria-pressed:bg-zinc-500 aria-pressed:text-white',
  'dark:border-zinc-600 dark:bg-transparent dark:text-zinc-200',
  'dark:aria-pressed:border-zinc-500 dark:aria-pressed:bg-zinc-500 dark:aria-pressed:text-white',
].join(' ');

const SECTIONS = {
  year: 'This past year',
  recent: 'One to five years ago',
  classic: 'Older, widely cited',
};

function safeUrl(url) {
  return /^https:\/\//i.test(url || '') ? url : '#';
}

export function renderSection(bucket) {
  const label = SECTIONS[bucket];
  if (!label) return '';
  return `<h3 class="col-span-full pt-2 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">${escapeHtml(label)}</h3>`;
}

/**
 * One paper, three faces. Quick is the default: the findings headline,
 * a short overview, and three one-line points. Findings is the longer
 * card. Abstract is the real title and the original abstract.
 * The date sits with the hashtags. The footer is the journal, the DOI, and
 * a button to the paper, on every face.
 */
function paperDoi(paper) {
  return String(paper.doi || '').replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '').trim();
}

function detailRow(label, value) {
  const missing = value === 'Not reported' || value === 'N/A';
  const tone = missing
    ? 'text-zinc-400 dark:text-zinc-500'
    : 'text-zinc-800 dark:text-zinc-100';
  return `<div class="flex gap-3 text-sm"><dt class="w-28 shrink-0 text-zinc-500 dark:text-zinc-400">${label}</dt><dd class="${tone}">${escapeHtml(value || 'Not reported')}</dd></div>`;
}

function studyBlock(details) {
  if (!details) return '';
  return `<div class="study-details mt-4 border-t border-zinc-100 pt-3 dark:border-zinc-800">
    <p class="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">Study details</p>
    <dl class="mt-2 space-y-1">
      ${detailRow('Approach', details.approach?.label)}
      ${detailRow('Participants', details.participants?.label)}
      ${detailRow('Design', details.design?.label)}
      ${detailRow('Effect size', details.effectSize?.label)}
      ${detailRow('Significance', details.significance?.label)}
    </dl>
  </div>`;
}

function studyChips(details) {
  const parts = studyChipParts(details);
  if (!parts.length) return '';
  return `<p class="study-chips mt-3 flex max-w-full flex-wrap gap-1.5">${parts.map((part) => (
    `<span class="max-w-full rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium break-words text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">${escapeHtml(part)}</span>`
  )).join(' ')}</p>`;
}

const STATUS_LABEL = {
  gold: 'Gold open access',
  green: 'Green open access',
  hybrid: 'Hybrid open access',
  bronze: 'Bronze open access',
  diamond: 'Diamond open access',
};

function practiceBadges(paper) {
  const badges = [];
  const access = paper.openAccess;
  if (access?.isOa) {
    const status = STATUS_LABEL[access.status] || 'Open access';
    badges.push(`<button type="button" data-practice="access" class="oa-badge inline-flex cursor-pointer items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-900 transition-colors hover:border-emerald-500 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100 dark:hover:border-emerald-600 dark:hover:bg-emerald-900" title="${escapeHtml(status)}">
      <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 7V5a4 4 0 0 1 7.5-2"></path><rect x="3" y="7" width="10" height="7" rx="1.5"></rect></svg>
      Open access
    </button>`);
  }
  const practices = paper.openPractices || {};
  const named = [
    ['openData', 'data', 'Open data'],
    ['openMaterials', '', 'Open materials'],
    ['preregistered', 'prereg', 'Preregistered'],
  ];
  for (const [key, practice, label] of named) {
    const badge = practices[key];
    if (!badge) continue;
    const tip = badge.url || badge.evidence || label;
    const klass = 'practice-badge inline-flex rounded-full border border-sky-300 bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-950 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-100';
    if (!practice) {
      badges.push(`<span class="${klass}" title="${escapeHtml(tip)}">${label}</span>`);
      continue;
    }
    badges.push(`<button type="button" data-practice="${practice}" class="${klass} cursor-pointer transition-colors hover:border-sky-500 hover:bg-sky-100 dark:hover:border-sky-600 dark:hover:bg-sky-900" title="${escapeHtml(tip)}">${label}</button>`);
  }
  return badges.join('');
}

export function renderCard(paper, journal = {}) {
  const color = safeColor(journal.color);
  const shortName = journal.shortName || paper.journal || 'Journal';
  const date = formatIssueDate(paper.published);
  const citations = formatCitations(paper.citedByCount);
  const authors = formatAuthors(paper.authors);
  const tags = (paper.tags || []).map((tag) => (
    `<button type="button" data-tag="${escapeHtml(tag)}" class="${CHIP} cursor-pointer !px-2 !py-0.5 text-xs transition-colors hover:border-zinc-500 hover:bg-zinc-100 dark:hover:border-zinc-400 dark:hover:bg-zinc-800">#${escapeHtml(tag)}</button>`
  )).join('');
  const points = (paper.quickPoints || []).map((item) => `<li>${escapeHtml(item)}</li>`).join('');
  const bullets = (paper.bullets || []).map((item) => `<li>${escapeHtml(item)}</li>`).join('');
  const doi = paperDoi(paper);
  const doiHref = doi ? `https://doi.org/${encodeURI(doi)}` : '';
  const readHref = (paper.openAccess?.isOa && paper.openAccess.freeUrl) || doiHref || safeUrl(paper.url);

  return `<article class="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-700 dark:bg-zinc-900" data-id="${escapeHtml(paper.id)}"${paper.slug ? ` data-slug="${escapeHtml(paper.slug)}"` : ''}>
    <header class="border-b border-zinc-100 px-4 py-3 dark:border-zinc-800">
      ${date ? `<time class="card-date mb-2 block text-left text-sm font-semibold text-zinc-800 dark:text-zinc-100" datetime="${escapeHtml(String(paper.published || '').slice(0, 10))}">${escapeHtml(date)}</time>` : ''}
      <div class="flex flex-wrap items-center gap-1.5">${tags}${practiceBadges(paper)}</div>
    </header>
    <div class="border-b border-zinc-100 px-3 py-2 dark:border-zinc-800">
      <div class="flex gap-1" role="tablist" aria-label="Card panels">
        <button type="button" data-go="0" aria-pressed="true" class="${TAB}">Quick</button>
        <button type="button" data-go="1" aria-pressed="false" class="${TAB}">Findings</button>
        <button type="button" data-go="2" aria-pressed="false" class="${TAB}">Abstract</button>
      </div>
    </div>
    <div class="overflow-hidden">
      <div class="track" data-panel="0">
        <section class="panel px-4 py-4" data-face="quick" aria-hidden="false">
          <h2 class="quick-title font-serif text-xl leading-snug text-zinc-900 dark:text-zinc-50">${escapeHtml(paper.headline)}</h2>
          <p class="quick-summary mt-3 text-[1.05rem] leading-relaxed text-zinc-700 dark:text-zinc-200">${escapeHtml(paper.quickSummary)}</p>
          <ul class="quick-points mt-3 list-disc space-y-1 pl-5 text-sm leading-snug text-zinc-600 dark:text-zinc-300">${points}</ul>
          ${studyChips(paper.studyDetails)}
        </section>
        <section class="panel px-4 py-4" data-face="findings" aria-hidden="true">
          <h2 class="findings-title font-serif text-xl leading-snug text-zinc-900 dark:text-zinc-50">${escapeHtml(paper.headline)}</h2>
          <p class="mt-3 text-[1.05rem] leading-relaxed text-zinc-700 dark:text-zinc-200">${escapeHtml(paper.plainSummary)}</p>
          <ul class="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">${bullets}</ul>
          ${studyBlock(paper.studyDetails)}
        </section>
        <section class="panel px-4 py-4" data-face="paper" aria-hidden="true">
          <p class="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">Paper</p>
          <h2 class="paper-title mt-1 font-serif text-lg leading-snug text-zinc-900 dark:text-zinc-50">${escapeHtml(formatTitle(paper.title))}</h2>
          <p class="original-abstract mt-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">${escapeHtml(paper.abstract)}</p>
          ${paper.slug ? `<p class="mt-4 text-xs text-zinc-500 dark:text-zinc-400"><a class="markdown-link underline-offset-2 hover:underline" href="${escapeHtml(siteUrl(`/papers/${paper.slug}.md`))}">Markdown</a></p>` : ''}
          ${authors ? `<p class="mt-4 text-sm text-zinc-600 dark:text-zinc-300">${escapeHtml(authors)}</p>` : ''}
          <p class="text-sm text-zinc-600 dark:text-zinc-300">${escapeHtml(paper.journal || shortName)}</p>
          ${citations ? `<p class="text-sm text-zinc-500 dark:text-zinc-400">${escapeHtml(citations)}</p>` : ''}
        </section>
      </div>
    </div>
    <footer class="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-zinc-100 px-4 py-3 dark:border-zinc-800">
      <span class="journal-badge inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100">
        <span class="h-2 w-2 shrink-0 rounded-full" style="background:${color}"></span>
        ${escapeHtml(shortName)}
      </span>
      ${doi ? `<a class="doi-link min-w-0 break-all text-xs font-medium text-zinc-500 underline-offset-2 hover:underline dark:text-zinc-400" href="${escapeHtml(doiHref)}">doi:${escapeHtml(doi)}</a>` : ''}
      <a class="read-paper ml-auto inline-flex shrink-0 items-center rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900" href="${escapeHtml(readHref)}" target="_blank" rel="noopener noreferrer">Read the paper</a>
    </footer>
  </article>`;
}

export function renderItems(all, start, slice, journalsById, asOf) {
  let html = '';
  slice.forEach((paper, index) => {
    const position = start + index;
    const bucket = bucketOf(paper.published, asOf);
    const previous = position === 0 ? null : bucketOf(all[position - 1].published, asOf);
    if (bucket !== previous) html += renderSection(bucket);
    html += renderCard(paper, journalsById.get(paper.journalId) || {});
  });
  return html;
}

export function renderDateFacets({ ranges = {}, years = [], range = '', year = '', month = '' } = {}) {
  const rangeHtml = DATE_RANGES.map((item) => {
    const count = ranges[item.id] || 0;
    const pressed = range === item.id;
    return `<button type="button" data-range="${item.id}" class="${CHIP}" aria-pressed="${pressed}">${item.label} (${count})</button>`;
  }).join('');
  const yearHtml = years.map((item) => {
    const pressed = !range && String(year) === String(item.year);
    return `<button type="button" data-year="${item.year}" class="${CHIP}" aria-pressed="${pressed}">${item.year} (${item.count})</button>`;
  }).join('');
  const selected = !range && years.find((item) => String(item.year) === String(year));
  const monthHtml = selected
    ? selected.months.map((item) => {
      const pressed = String(month) === String(item.month);
      return `<button type="button" data-month="${item.month}" class="${CHIP}" aria-pressed="${pressed}">${escapeHtml(item.label)} (${item.count})</button>`;
    }).join('')
    : '';
  return { rangeHtml, yearHtml, monthHtml, showMonths: Boolean(monthHtml) };
}

function filterSection(id, label, body) {
  return `<section class="filter-section border-b border-zinc-200 last:border-b-0 dark:border-zinc-800">
    <button type="button" class="section-toggle flex w-full items-center gap-2 py-2.5 text-left text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400" data-section-toggle="${id}" aria-expanded="false" aria-controls="section-${id}">
      <svg class="chevron" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5 6 7.5 9 4.5"></path></svg>
      <span>${label}</span>
      <span class="section-count ml-auto min-w-5 rounded-full bg-zinc-900 px-1.5 py-0.5 text-center text-[11px] font-semibold normal-case tracking-normal text-white dark:bg-zinc-100 dark:text-zinc-900" data-section-count="${id}" hidden>0</span>
    </button>
    <div id="section-${id}" class="section-panel pb-3" hidden>
      <div class="flex flex-wrap gap-2">${body}</div>
    </div>
  </section>`;
}

export function renderShell({ journals, tags }) {
  const journalChips = [
    `<button type="button" data-journal="" class="${CHIP}" aria-pressed="true">All journals</button>`,
    ...journals.map((journal) => (
      `<button type="button" data-journal="${escapeHtml(journal.id)}" class="${CHIP}" aria-pressed="false"><span class="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style="background:${safeColor(journal.color)}"></span>${escapeHtml(journal.shortName)}</button>`
    )),
  ].join('');
  const tagChips = [
    `<button type="button" data-tag="" class="${CHIP}" aria-pressed="true">All topics</button>`,
    ...tags.map((tag) => (
      `<button type="button" data-tag="${escapeHtml(tag)}" class="${CHIP}" aria-pressed="false">#${escapeHtml(tag)}</button>`
    )),
  ].join('');

  return `<div id="feed-root" class="mx-auto w-full max-w-[1030px]" data-drawer="closed">
    <header id="site-header" class="sticky top-0 z-30 flex items-center gap-3 border-b border-zinc-200 bg-zinc-50/95 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
      <div class="header-filters shrink-0">
        <button type="button" id="filters-toggle" class="${CHIP} inline-flex items-center gap-2" aria-expanded="false" aria-controls="filters">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
            <path d="M2 4h12M2 8h12M2 12h12"></path>
          </svg>
          <span>Filters</span>
          <span id="filter-count" class="inline-flex min-w-5 items-center justify-center rounded-full bg-zinc-900 px-1.5 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900" hidden>0</span>
        </button>
      </div>
      <div class="header-main flex min-w-0 flex-1 items-center justify-between gap-3">
        <div class="min-w-0 py-0.5">
          <h1 class="site-title font-serif text-2xl text-zinc-900 dark:text-zinc-50 sm:text-3xl">${escapeHtml(SITE_NAME)}</h1>
          <p class="text-sm text-zinc-600 dark:text-zinc-300 sm:text-base">The latest papers from psychology journals</p>
        </div>
        <button type="button" id="theme" class="${CHIP} shrink-0">Light mode</button>
      </div>
    </header>
    <div class="flex items-start">
      <div id="filters-backdrop" class="filters-backdrop" hidden></div>
      <aside id="filters" class="filters-drawer" aria-labelledby="filters-title" aria-hidden="true">
        <div class="mb-4 flex items-center justify-between gap-2">
          <p id="filters-title" class="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Filters</p>
          <button type="button" id="filters-close" class="${CHIP} xl:hidden" aria-label="Close filters">Close</button>
        </div>
        <div class="mb-4">
          <label for="search" class="mb-1 block text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">Search</label>
          <div class="flex items-center gap-2">
            <input id="search" type="search" enterkeyhint="search" autocomplete="off" placeholder="Headline, finding, title…" class="min-w-0 flex-1 rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100" />
            <button type="button" id="search-clear" class="${CHIP} !px-2.5" hidden>Clear</button>
          </div>
          <p id="search-count" class="mt-1 text-xs text-zinc-500 dark:text-zinc-400" hidden></p>
        </div>
        ${filterSection('journals', 'Journals', journalChips)}
        ${filterSection('date', 'Date', '<div id="date-ranges" class="flex flex-wrap gap-2"></div><p class="mb-2 mt-3 w-full text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">By year</p><div id="date-years" class="flex flex-wrap gap-2"></div><div id="date-months" class="mt-2 flex w-full flex-wrap gap-2" hidden></div>')}
        ${filterSection('topics', 'Topics', tagChips)}
        ${filterSection('science', 'Open science', [
          `<button type="button" data-practice="access" class="${CHIP}" aria-pressed="false">Open access</button>`,
          `<button type="button" data-practice="data" class="${CHIP}" aria-pressed="false">Open data</button>`,
          `<button type="button" data-practice="prereg" class="${CHIP}" aria-pressed="false">Preregistered</button>`,
        ].join(''))}
      </aside>
      <div id="feed-column" class="min-w-0 flex-1 px-4 pt-4 pb-16">
        <div class="mx-auto w-full max-w-[580px]">
          <p id="count" class="mb-3 text-sm text-zinc-500 dark:text-zinc-400">Showing <span id="shown">0</span> of <span id="total">0</span></p>
          <div id="feed" class="flex flex-col gap-4"></div>
          <p id="status" class="mt-4 flex items-center justify-center gap-2 text-sm text-zinc-500 dark:text-zinc-400" hidden aria-live="polite">
            <span class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-600 dark:border-t-zinc-200"></span>
            Loading more papers…
          </p>
          <button type="button" id="more" class="${CHIP} mx-auto mt-4 block">Load more</button>
          <div id="sentinel" class="h-px"></div>
        </div>
      </div>
    </div>
  </div>`;
}
