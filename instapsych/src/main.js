import '@fontsource/literata/latin-600.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-600.css';
import './style.css';
import { dateFacets } from './date.js';
import { orderPapers } from './order.js';
import { filterPapers, PAGE_SIZE } from './page.js';
import { renderDateFacets, renderItems, renderShell } from './render.js';
import { SITE_NAME, siteUrl } from './site.js';
import { TAGS } from './tags.js';
import { resolveTheme } from './theme.js';

const app = document.querySelector('#app');

function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

const themeQuery = window.matchMedia('(prefers-color-scheme: dark)');
let themeChosen = false;

function readTheme() {
  let explicit = false;
  let stored = '';
  try {
    explicit = localStorage.getItem('pp-theme-explicit') === '1';
    stored = localStorage.getItem('pp-theme') || '';
  } catch {
    explicit = false;
  }
  themeChosen = explicit && (stored === 'light' || stored === 'dark');
  return resolveTheme({ explicit: themeChosen, stored, systemDark: themeQuery.matches });
}

function watchSystemTheme() {
  const apply = () => {
    if (themeChosen) return;
    applyTheme(themeQuery.matches ? 'dark' : 'light');
  };
  if (themeQuery.addEventListener) themeQuery.addEventListener('change', apply);
  else themeQuery.addListener(apply);
}

let data = null;
let journal = '';
let tag = '';
let openAccess = false;
let openData = false;
let preregistered = false;
let range = '';
let year = '';
let month = '';
let query = '';
let searchTimer = 0;
let shown = 0;
let loading = false;
let suspend = false;
let cacheKey = '';
let cached = [];
let journalsById = new Map();

const RANGE_IDS = new Set(['week', 'month', '3m', 'year']);

function criteria(extra = {}) {
  return {
    journalId: journal,
    tag,
    openAccess,
    openData,
    preregistered,
    query,
    asOf: todayString(),
    ...extra,
  };
}

function ordered() {
  const key = `${journal}|${tag}|${openAccess}|${openData}|${preregistered}|${range}|${year}|${month}|${query}|${data.shuffleSeed}|${todayString()}`;
  if (key === cacheKey) return cached;
  const filtered = filterPapers(data.papers, criteria({ range, year, month }));
  cached = orderPapers(filtered, { asOf: todayString(), seed: data.shuffleSeed }).ordered;
  cacheKey = key;
  return cached;
}

function writeUrl() {
  const params = new URLSearchParams();
  if (journal) params.set('journal', journal);
  if (tag) params.set('tag', tag);
  if (openAccess) params.set('oa', '1');
  if (openData) params.set('data', '1');
  if (preregistered) params.set('prereg', '1');
  if (query) params.set('q', query);
  if (range) params.set('range', range);
  else if (year) {
    params.set('year', year);
    if (month) params.set('month', String(month));
  }
  const search = params.toString();
  const next = `${location.pathname}${search ? `?${search}` : ''}${location.hash}`;
  history.replaceState(null, '', next);
}

const wideQuery = window.matchMedia('(min-width: 1280px)');
let desktopOpen = true;

function syncChips() {
  document.querySelectorAll('[data-journal]').forEach((button) => {
    button.setAttribute('aria-pressed', String((button.dataset.journal || '') === journal));
  });
  document.querySelectorAll('[data-tag]').forEach((button) => {
    if (button.closest('#feed')) return;
    button.setAttribute('aria-pressed', String((button.dataset.tag || '') === tag));
  });
  document.querySelectorAll('[data-practice]').forEach((button) => {
    const on = (button.dataset.practice === 'access' && openAccess)
      || (button.dataset.practice === 'data' && openData)
      || (button.dataset.practice === 'prereg' && preregistered);
    button.setAttribute('aria-pressed', String(on));
  });
  const scienceCount = (openAccess ? 1 : 0) + (openData ? 1 : 0) + (preregistered ? 1 : 0);
  const dateCount = (range ? 1 : 0) + (year ? 1 : 0) + (month ? 1 : 0);
  setSectionCount('journals', journal ? 1 : 0);
  setSectionCount('date', dateCount);
  setSectionCount('topics', tag ? 1 : 0);
  setSectionCount('science', scienceCount);
  paintDates();
  const searchCount = document.querySelector('#search-count');
  const clear = document.querySelector('#search-clear');
  if (clear) clear.hidden = !query;
  if (searchCount) {
    searchCount.hidden = !query;
    const total = ordered().length;
    searchCount.textContent = `${total} ${total === 1 ? 'result' : 'results'}`;
  }
  const count = (journal ? 1 : 0) + (tag ? 1 : 0) + scienceCount + dateCount + (query ? 1 : 0);
  const badge = document.querySelector('#filter-count');
  if (badge) {
    badge.hidden = count === 0;
    badge.textContent = String(count);
  }
  const toggle = document.querySelector('#filters-toggle');
  if (toggle) {
    const label = count === 0
      ? 'Filters'
      : `Filters, ${count} active ${count === 1 ? 'filter' : 'filters'}`;
    toggle.setAttribute('aria-label', label);
  }
}

const SECTION_KEY = 'pp-filter-sections';
const FILTER_SECTIONS = ['journals', 'date', 'topics', 'science'];

function readSections() {
  const closed = Object.fromEntries(FILTER_SECTIONS.map((id) => [id, false]));
  try {
    const stored = JSON.parse(localStorage.getItem(SECTION_KEY) || '{}');
    for (const id of FILTER_SECTIONS) closed[id] = stored[id] === true;
  } catch {
    /* keep every section collapsed */
  }
  return closed;
}

function applySections(state) {
  for (const id of FILTER_SECTIONS) {
    const open = state[id] === true;
    const button = document.querySelector(`[data-section-toggle="${id}"]`);
    const panel = document.querySelector(`#section-${id}`);
    if (!button || !panel) continue;
    button.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
  }
}

function toggleSection(id) {
  const state = readSections();
  state[id] = !state[id];
  try {
    localStorage.setItem(SECTION_KEY, JSON.stringify(state));
  } catch {
    /* the section still opens for this visit */
  }
  applySections(state);
}

function setSectionCount(id, count) {
  const badge = document.querySelector(`[data-section-count="${id}"]`);
  if (!badge) return;
  badge.hidden = count <= 0;
  badge.textContent = String(count);
}

function drawerParts() {
  return {
    root: document.querySelector('#feed-root'),
    drawer: document.querySelector('#filters'),
    toggle: document.querySelector('#filters-toggle'),
    backdrop: document.querySelector('#filters-backdrop'),
    close: document.querySelector('#filters-close'),
  };
}

function setDrawer(open, { moveFocus = false, restoreFocus = false } = {}) {
  const { root, drawer, toggle, backdrop, close } = drawerParts();
  if (!root || !drawer || !toggle) return;
  const overlay = !wideQuery.matches;
  root.dataset.drawer = open ? 'open' : 'closed';
  toggle.setAttribute('aria-expanded', String(open));
  drawer.setAttribute('aria-hidden', String(!open));
  drawer.inert = !open;
  if (overlay && open) {
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
  } else {
    drawer.removeAttribute('role');
    drawer.removeAttribute('aria-modal');
  }
  if (backdrop) backdrop.hidden = !(overlay && open);
  document.body.style.overflow = overlay && open ? 'hidden' : '';
  const header = document.querySelector('#site-header');
  const column = document.querySelector('#feed-column');
  if (header) header.inert = overlay && open;
  if (column) column.inert = overlay && open;
  if (overlay && open && moveFocus) close?.focus();
  if (restoreFocus) toggle.focus();
}

function toggleDrawer() {
  const { toggle } = drawerParts();
  const next = toggle.getAttribute('aria-expanded') !== 'true';
  if (wideQuery.matches) desktopOpen = next;
  setDrawer(next, {
    moveFocus: next && !wideQuery.matches,
    restoreFocus: !next && !wideQuery.matches,
  });
}

function closeOverlay() {
  if (wideQuery.matches) return;
  if (document.querySelector('#feed-root')?.dataset.drawer !== 'open') return;
  setDrawer(false, { restoreFocus: true });
}

function paintDates() {
  const facets = dateFacets(filterPapers(data.papers, criteria()), todayString());
  const html = renderDateFacets({ ...facets, range, year, month });
  const ranges = document.querySelector('#date-ranges');
  const years = document.querySelector('#date-years');
  const months = document.querySelector('#date-months');
  if (ranges) ranges.innerHTML = html.rangeHtml;
  if (years) years.innerHTML = html.yearHtml;
  if (months) {
    months.innerHTML = html.monthHtml;
    months.hidden = !html.showMonths;
  }
}

function focusableIn(drawer) {
  return [...drawer.querySelectorAll('button, a[href], input')].filter((node) => node.offsetParent !== null);
}

function paint(reset) {
  const list = ordered();
  const feed = document.querySelector('#feed');
  if (reset) {
    feed.innerHTML = '';
    shown = Math.min(PAGE_SIZE, list.length);
  }
  if (!list.length) {
    feed.innerHTML = '<p class="col-span-full rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-zinc-500 dark:border-zinc-700">No papers match these filters.</p>';
  } else {
    const have = feed.querySelectorAll('article').length;
    const slice = list.slice(have, shown);
    if (slice.length) {
      feed.insertAdjacentHTML('beforeend', renderItems(list, have, slice, journalsById, todayString()));
    }
  }
  const visible = Math.min(shown, list.length);
  document.querySelector('#shown').textContent = String(visible);
  document.querySelector('#total').textContent = String(list.length);
  document.querySelector('#more').hidden = visible >= list.length;
  syncChips();
}

function resetFeed() {
  suspend = true;
  cacheKey = '';
  window.scrollTo(0, 0);
  paint(true);
  window.setTimeout(() => {
    suspend = false;
  }, 80);
}

function loadMore() {
  if (suspend || loading) return;
  const total = ordered().length;
  if (shown >= total) return;
  loading = true;
  document.querySelector('#status').hidden = false;
  window.setTimeout(() => {
    shown = Math.min(total, shown + PAGE_SIZE);
    paint(false);
    loading = false;
    document.querySelector('#status').hidden = true;
  }, 160);
}

const FACES = ['quick', 'findings', 'paper'];

function setPanel(article, index) {
  if (!article) return;
  const count = FACES.length;
  const next = ((index % count) + count) % count;
  article.querySelector('.track').dataset.panel = String(next);
  FACES.forEach((face, faceIndex) => {
    article.querySelector(`[data-face="${face}"]`).setAttribute('aria-hidden', String(faceIndex !== next));
    article.querySelector(`[data-go="${faceIndex}"]`).setAttribute('aria-pressed', String(faceIndex === next));
  });
}

function applyTheme(next, { explicit = false } = {}) {
  document.documentElement.dataset.theme = next;
  if (explicit) {
    themeChosen = true;
    try {
      localStorage.setItem('pp-theme', next);
      localStorage.setItem('pp-theme-explicit', '1');
    } catch {
      /* the toggle still works for this visit */
    }
  }
  const button = document.querySelector('#theme');
  if (button) button.textContent = next === 'dark' ? 'Light mode' : 'Dark mode';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = next === 'dark' ? '#09090b' : '#fafafa';
}

function selectJournal(value) {
  journal = value === '' ? '' : (journal === value ? '' : value);
  writeUrl();
  resetFeed();
  closeOverlay();
}

function selectTag(value) {
  tag = value === '' ? '' : (tag === value ? '' : value);
  writeUrl();
  resetFeed();
  closeOverlay();
}

function selectPractice(name) {
  if (name === 'access') openAccess = !openAccess;
  if (name === 'data') openData = !openData;
  if (name === 'prereg') preregistered = !preregistered;
  writeUrl();
  resetFeed();
  closeOverlay();
}

function selectRange(value) {
  if (range === value) range = '';
  else {
    range = value;
    year = '';
    month = '';
  }
  writeUrl();
  resetFeed();
  closeOverlay();
}

function selectYear(value) {
  const next = String(value);
  if (year === next) {
    year = '';
    month = '';
  } else {
    year = next;
    month = '';
    range = '';
  }
  writeUrl();
  resetFeed();
  closeOverlay();
}

function selectMonth(value) {
  const next = String(Number(value));
  month = month === next ? '' : next;
  range = '';
  writeUrl();
  resetFeed();
  closeOverlay();
}

function applyQuery(value) {
  query = String(value || '').trim();
  writeUrl();
  resetFeed();
}

function permalinkSlug() {
  const match = /^#\/p\/([a-z0-9-]+)$/.exec(location.hash || '');
  return match ? match[1] : '';
}

function syncMarkdownLink() {
  const link = document.querySelector('#markdown-alternate');
  if (!link) return;
  const slug = permalinkSlug();
  link.href = slug ? siteUrl(`/papers/${slug}.md`) : siteUrl('/index.md');
}

function revealPermalink() {
  syncMarkdownLink();
  const slug = permalinkSlug();
  if (!slug) return;
  let list = ordered();
  let index = list.findIndex((paper) => paper.slug === slug);
  if (index < 0) {
    journal = '';
    tag = '';
    openAccess = false;
    openData = false;
    preregistered = false;
    range = '';
    year = '';
    month = '';
    query = '';
    const search = document.querySelector('#search');
    if (search) search.value = '';
    cacheKey = '';
    writeUrl();
    list = ordered();
    index = list.findIndex((paper) => paper.slug === slug);
  }
  if (index < 0) return;
  if (index >= shown) {
    shown = index + 1;
    paint(false);
  }
  document.querySelector(`article[data-slug="${CSS.escape(slug)}"]`)?.scrollIntoView({ block: 'start' });
}

function bind(root) {
  root.addEventListener('click', (event) => {
    if (event.target.closest('#theme')) {
      applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', { explicit: true });
      return;
    }
    if (event.target.closest('#filters-toggle')) {
      toggleDrawer();
      return;
    }
    if (event.target.closest('#filters-close') || event.target.closest('#filters-backdrop')) {
      closeOverlay();
      return;
    }
    if (event.target.closest('#more')) {
      loadMore();
      return;
    }
    if (event.target.closest('#search-clear')) {
      const search = document.querySelector('#search');
      if (search) search.value = '';
      applyQuery('');
      search?.focus();
      return;
    }
    const sectionToggle = event.target.closest('[data-section-toggle]');
    if (sectionToggle) {
      toggleSection(sectionToggle.dataset.sectionToggle || '');
      return;
    }
    const rangeButton = event.target.closest('[data-range]');
    if (rangeButton) {
      selectRange(rangeButton.dataset.range || '');
      return;
    }
    const yearButton = event.target.closest('[data-year]');
    if (yearButton) {
      selectYear(yearButton.dataset.year || '');
      return;
    }
    const monthButton = event.target.closest('[data-month]');
    if (monthButton) {
      selectMonth(monthButton.dataset.month || '');
      return;
    }
    const practiceButton = event.target.closest('[data-practice]');
    if (practiceButton) {
      selectPractice(practiceButton.dataset.practice || '');
      return;
    }
    const journalButton = event.target.closest('[data-journal]');
    if (journalButton && !journalButton.closest('#feed')) {
      selectJournal(journalButton.dataset.journal || '');
      return;
    }
    const tagButton = event.target.closest('[data-tag]');
    if (tagButton) {
      selectTag(tagButton.dataset.tag || '');
      return;
    }
    const go = event.target.closest('[data-go]');
    if (go) {
      setPanel(go.closest('article'), Number(go.dataset.go));
    }
  });

  let startX = 0;
  root.addEventListener('touchstart', (event) => {
    startX = event.changedTouches[0].clientX;
  }, { passive: true });
  root.addEventListener('touchend', (event) => {
    const article = event.target.closest('article');
    if (!article) return;
    const delta = event.changedTouches[0].clientX - startX;
    if (Math.abs(delta) < 48) return;
    const current = Number(article.querySelector('.track').dataset.panel || 0);
    setPanel(article, current + (delta < 0 ? 1 : -1));
  }, { passive: true });

  root.addEventListener('keydown', (event) => {
    const { drawer } = drawerParts();
    const open = document.querySelector('#feed-root')?.dataset.drawer === 'open';
    if (!open || wideQuery.matches) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeOverlay();
      return;
    }
    if (event.key !== 'Tab' || !drawer) return;
    const nodes = focusableIn(drawer);
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  wideQuery.addEventListener('change', () => {
    setDrawer(wideQuery.matches ? desktopOpen : false);
  });

  const search = document.querySelector('#search');
  search?.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => applyQuery(search.value), 200);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
    const active = document.activeElement;
    const tagName = active?.tagName;
    if (tagName === 'INPUT' || tagName === 'TEXTAREA' || active?.isContentEditable) return;
    event.preventDefault();
    if (!wideQuery.matches && document.querySelector('#feed-root')?.dataset.drawer !== 'open') {
      setDrawer(true, { moveFocus: false });
    }
    document.querySelector('#search')?.focus();
  });
  window.addEventListener('hashchange', () => revealPermalink());

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadMore();
    }, { rootMargin: '240px' });
    observer.observe(document.querySelector('#sentinel'));
  }
}

async function start() {
  const response = await fetch('/data/papers.json');
  if (!response.ok) throw new Error(`papers.json returned ${response.status}`);
  data = await response.json();
  document.title = SITE_NAME;
  journalsById = new Map((data.journals || []).map((item) => [item.id, item]));
  const used = new Set(data.papers.flatMap((paper) => paper.tags || []));
  const tags = TAGS.filter((id) => used.has(id));
  app.innerHTML = renderShell({ journals: data.journals || [], tags });
  applySections(readSections());
  setDrawer(wideQuery.matches ? desktopOpen : false);
  applyTheme(readTheme());
  watchSystemTheme();

  const params = new URLSearchParams(location.search);
  const requestedJournal = params.get('journal') || '';
  const requestedTag = params.get('tag') || '';
  journal = journalsById.has(requestedJournal) ? requestedJournal : '';
  tag = used.has(requestedTag) ? requestedTag : '';
  openAccess = params.get('oa') === '1';
  openData = params.get('data') === '1';
  preregistered = params.get('prereg') === '1';
  const requestedRange = params.get('range') || '';
  const requestedYear = params.get('year') || '';
  const requestedMonth = Number(params.get('month') || '');
  if (RANGE_IDS.has(requestedRange)) range = requestedRange;
  else if (/^\d{4}$/.test(requestedYear)) {
    year = requestedYear;
    if (requestedMonth >= 1 && requestedMonth <= 12) month = String(requestedMonth);
  }
  query = (params.get('q') || '').trim();
  const search = document.querySelector('#search');
  if (search) search.value = query;
  paint(true);
  bind(document.querySelector('#feed-root'));
  revealPermalink();
}

start().catch((error) => {
  console.error(error);
  app.innerHTML = '<p class="mx-auto max-w-xl px-4 py-16 text-zinc-600">The paper list could not be loaded.</p>';
});
