export function tidyAbstract(text) {
  return String(text || '')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\s+/g, ' ')
    .trim();
}

export function decodeText(text) {
  return tidyAbstract(
    String(text || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
      .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16))),
  );
}

export function reconstructAbstract(index) {
  if (!index || typeof index !== 'object') return '';
  const words = [];
  for (const [word, positions] of Object.entries(index)) {
    if (!Array.isArray(positions)) continue;
    for (const position of positions) {
      if (Number.isInteger(position) && position >= 0 && position < 20000) {
        words[position] = word;
      }
    }
  }
  let text = '';
  for (const word of words) {
    if (word == null) continue;
    text += (text ? ' ' : '') + word;
  }
  return tidyAbstract(text);
}

export function stripJats(xml) {
  if (!xml) return '';
  const withoutTitles = String(xml)
    .replace(/<jats:title[^>]*>[\s\S]*?<\/jats:title>/gi, ' ')
    .replace(/<\/(?:jats:)?p>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodeText(withoutTitles).replace(/^abstract\s*[:.]?\s*/i, '').trim();
}

const ABBREVIATION = /\b(e\.g|i\.e|vs|cf|Dr|Mr|Ms|Mrs|Prof|Jr|Sr|St|Fig|Eq|Vol|pp|ca|approx|al)\./gi;

const ENGLISH_WORDS = new Set(
  'the of and to in that for with was were from this these their not or as on by are is be an its which have has had been who into about than can may we our they them it at but'.split(' '),
);
const OTHER_WORDS = new Set(
  'de del que una se por con para como sus este esta pero los las fue entre sobre dos uma pela pelo el la les dans pour par sur avec sont cette qui du au aux und den dem des ein eine nicht mit auf von ist sind sich auch der das'.split(' '),
);
const NON_ENGLISH_MARK = /[áéíóúñüàèòçâêîôûäëïö]/i;

function languageScores(text) {
  const words = String(text || '')
    .toLowerCase()
    .replace(/[^a-záéíóúüñàèòçâêîôûäëïö]+/giu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  let english = 0;
  let other = 0;
  for (const word of words) {
    if (ENGLISH_WORDS.has(word)) english += 1;
    if (OTHER_WORDS.has(word)) other += 1;
  }
  return { english, other };
}

const FRONT_MATTER_TYPES = new Set(['editorial', 'erratum', 'paratext']);

/**
 * Issue overviews and other editorial front matter, not studies.
 * The abstract and title checks are anchored at the start, so a study that
 * only mentions "this issue" later in the text is kept.
 */
const ISSUE_ABSTRACT = /^(?:this issue of the journal|in this month['’]s issue|in this issue|this issue)\b/i;
const ISSUE_TITLE = /^in this issue\b/i;

function workKind(type) {
  const value = String(type || '').trim().toLowerCase();
  if (!value) return '';
  const slash = value.lastIndexOf('/');
  return slash >= 0 ? value.slice(slash + 1) : value;
}

export function isEditorialFrontMatter({ title = '', abstract = '', type = '' } = {}) {
  if (FRONT_MATTER_TYPES.has(workKind(type))) return true;
  if (ISSUE_TITLE.test(String(title || '').trim())) return true;
  if (ISSUE_ABSTRACT.test(String(abstract || '').trim())) return true;
  return false;
}

/**
 * True when an English title is paired with an abstract in another language.
 * OpenAlex sometimes attaches a different repository article's abstract to a
 * work. A translated abstract that is too short to judge is left alone, and a
 * title that is itself in that other language is not flagged.
 */
export function abstractDisagreesWithTitle(title, abstract) {
  const titleScores = languageScores(title);
  const abstractScores = languageScores(abstract);
  const titleNonEnglish = titleScores.other > titleScores.english || NON_ENGLISH_MARK.test(title);
  if (titleNonEnglish && titleScores.english < 2) return false;
  return abstractScores.other >= 12
    && abstractScores.other >= abstractScores.english * 2
    && abstractScores.english < 8;
}

export function splitSentences(text) {
  const cleaned = tidyAbstract(text);
  if (!cleaned) return [];
  const masked = cleaned
    .replace(ABBREVIATION, (match) => match.replace(/\./g, '∯'))
    .replace(/\b([A-Z])\./g, '$1∯');
  return masked
    .split(/(?<=[.!?])\s+(?=[A-Z“"‘'])/)
    .map((part) => part.replace(/∯/g, '.').trim())
    .filter(Boolean);
}
