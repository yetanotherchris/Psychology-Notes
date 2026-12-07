import { cleanAbstract, extractiveSummary, splitSentences } from './summary.js';
import { MAX_TAGS, MIN_TAGS, TAG_IDS } from './tags.js';

const TAG_RULES = [
  ['autism', /autis|\bASD\b|asperger/i],
  ['adhd', /\bADHD\b|attention[- ]deficit|hyperactiv/i],
  ['psychiatry', /psychiatr|antipsychotic|antidepressant/i],
  ['therapy', /psychotherap|therap(y|ies|ist)|counsel(?:l?ing|l?or)?s?|\bCBT\b|\bDBT\b|cognitive[- ]behavio|psychodynam|person[- ]cent|acceptance and commitment/i],
  ['personality-disorders', /personality disorder|borderline|narcissis|antisocial|\bpsychopath(?:y|ic|s)?\b|histrionic|cluster[- ]b/i],
  ['psychosis', /schizo|\bpsychos(?:is|es)\b|psychotic/i],
  ['depression', /\b(?:depression|depressive|major depress)\b/i],
  ['anxiety', /\banxi|\bpanic\b|phobi/i],
  ['attachment', /\battachment\b|\bromantic\b|\bpartner(?:s|ed)?\b|\bbreak-?ups?\b/i],
  ['loneliness', /\blonel/i],
  ['mental-health', /\bdepress|\banxiety|\bmental health|\bpsychopath|\bdisorder\b|\badhd\b|\bautis|\bpsychiatr/i],
  ['clinical', /\bclinical\b|\btherap|\bpatient|\btreatment\b|\bpsychiatr/i],
  ['memory', /\bmemor|\brecall\b/i],
  ['learning', /\blearn|\bcondition(?:ing|ed)\b/i],
  ['language', /\blanguage\b|\bspeech\b|\bwords?\b/i],
  ['perception', /\bpercept|\bvisual\b|\bauditory\b/i],
  ['decision', /\bdecision|\bchoices?\b|\brational/i],
  ['bias', /\bbias\b|\bstereotyp|\bprejudic/i],
  ['emotion', /\bemotion|\baffect|\bmood\b/i],
  ['stress', /\bstress\b/i],
  ['motivation', /\bmotivat|\bgoals?\b/i],
  ['personality', /\bpersonality\b|\btraits?\b/i],
  ['identity', /\bidentity\b|\bself-esteem\b/i],
  ['relationships', /\brelationship|\bmarriage|\bfriend(?:s|ship)?\b/i],
  ['development', /\bchild(?:ren|hood)?\b|\binfant|\badolescen|\bdevelop|\bautis/i],
  ['culture', /\bcultur|\bcross-cultural\b/i],
  ['neuroscience', /\bbrain\b|\bneural\b|\bfmri\b|\bneuroscien/i],
  ['health', /\bhealth\b|\billness\b|\bsleep\b/i],
  ['wellbeing', /\bwell-?being\b|\bhappiness\b|\blife satisfaction\b/i],
  ['social', /\bsocial\b|\bgroups?\b/i],
  ['cognition', /\bcognit|\bthinking\b|\battention\b|\badhd\b|\bhyperactiv/i],
  ['methods', /\bmeta-analysis\b|\bmethods?\b|\bstatistical\b|\bmodels?\b/i],
];

export function guessTags(text) {
  const hits = [];
  for (const [tag, pattern] of TAG_RULES) {
    if (pattern.test(text) && !hits.includes(tag)) hits.push(tag);
    if (hits.length === MAX_TAGS) break;
  }
  for (const tag of ['cognition', 'social']) {
    if (hits.length >= MIN_TAGS) break;
    if (!hits.includes(tag)) hits.push(tag);
  }
  return hits.slice(0, MAX_TAGS);
}

function clip(text, max) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return (space > 40 ? cut.slice(0, space) : cut).trim();
}

function asHeadline(sentence) {
  return clip(String(sentence || '').replace(/[.!?]+$/, ''), 110);
}

/** True when the summary repeats a long run of the abstract's words. */
export function sharesLongPhrase(summary, abstract, words = 8) {
  const norm = (value) => String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const source = norm(abstract);
  const parts = norm(summary).split(' ').filter(Boolean);
  for (let i = 0; i + words <= parts.length; i += 1) {
    const phrase = parts.slice(i, i + words).join(' ');
    if (phrase.length > 24 && source.includes(phrase)) return true;
  }
  return false;
}

function normalizeTags(tags, backupText) {
  const clean = [];
  for (const tag of tags || []) {
    const id = String(tag || '').trim().toLowerCase();
    if (TAG_IDS.has(id) && !clean.includes(id)) clean.push(id);
  }
  if (clean.length < 2) {
    for (const tag of guessTags(backupText)) {
      if (!clean.includes(tag)) clean.push(tag);
      if (clean.length >= MIN_TAGS) break;
    }
  }
  return clean.slice(0, MAX_TAGS);
}

function normText(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/**
 * Problems with one card. Empty means the card can ship.
 * Does not fill in missing tags. Set `phrase` to also reject an 8-word
 * run copied from the abstract.
 */
export function cardErrors(card, paper, { phrase = false } = {}) {
  const errors = [];
  if (!card || typeof card !== 'object') return ['missing rewrite'];
  const headline = String(card.headline || '').replace(/\s+/g, ' ').trim();
  const plainSummary = String(card.plainSummary || '').replace(/\s+/g, ' ').trim();
  const bullets = Array.isArray(card.bullets)
    ? card.bullets.map((item) => String(item).replace(/\s+/g, ' ').trim()).filter(Boolean)
    : [];
  const tags = Array.isArray(card.tags)
    ? card.tags.map((tag) => String(tag).trim().toLowerCase())
    : [];
  if (headline.length < 12 || headline.length > 140) errors.push(`headline length ${headline.length}`);
  if (/[.!?]$/.test(headline)) errors.push('headline ends with punctuation');
  if (/^(this paper|the authors|researchers)\b/i.test(headline)) errors.push('headline opener');
  if (/^(this paper|the authors|researchers)\b/i.test(plainSummary)) errors.push('summary opener');
  if (paper && normText(headline) === normText(paper.title)) errors.push('headline copies the title');
  const sentences = splitSentences(plainSummary);
  if (plainSummary.length < 40) errors.push('summary too short');
  if (sentences.length < 1 || sentences.length > 2) errors.push(`summary sentences ${sentences.length}`);
  if (paper?.abstract && plainSummary && paper.abstract.includes(plainSummary.slice(0, 80))) {
    errors.push('summary copies the abstract');
  }
  if (phrase && paper?.abstract && sharesLongPhrase(plainSummary, paper.abstract)) {
    errors.push('summary repeats a long phrase from the abstract');
  }
  if (bullets.length < 3 || bullets.length > 5) errors.push(`bullets ${bullets.length}`);
  for (const bullet of bullets) {
    if (bullet.length < 8) errors.push('bullet too short');
  }
  if (new Set(tags).size !== tags.length) errors.push('duplicate tags');
  if (tags.length < MIN_TAGS || tags.length > MAX_TAGS) errors.push(`tags ${tags.length}`);
  for (const tag of tags) {
    if (!TAG_IDS.has(tag)) errors.push(`bad tag ${tag}`);
  }
  if (card.summaryMode && card.summaryMode !== 'llm') errors.push('summaryMode must be llm');
  errors.push(...quickErrors(card, { plainSummary, bullets }));
  return errors;
}

function wordCount(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

/** Quick tab: one short overview and exactly three one-line points. */
export function quickErrors(card, findings = {}) {
  const errors = [];
  const quickSummary = String(card?.quickSummary || '').replace(/\s+/g, ' ').trim();
  const points = Array.isArray(card?.quickPoints)
    ? card.quickPoints.map((item) => String(item).replace(/\s+/g, ' ').trim())
    : [];
  const plain = String(findings.plainSummary || card?.plainSummary || '');
  const bullets = findings.bullets || card?.bullets || [];
  const sentences = splitSentences(quickSummary);
  if (quickSummary.length < 20) errors.push('quick summary too short');
  if (sentences.length < 1 || sentences.length > 2) errors.push(`quick summary sentences ${sentences.length}`);
  if (plain && normText(quickSummary) === normText(plain)) errors.push('quick summary copies the findings summary');
  if (plain && sharesLongPhrase(quickSummary, plain, 8)) errors.push('quick summary repeats the findings summary');
  if (points.length !== 3) errors.push(`quick points ${points.length}`);
  const findingText = [plain, ...(bullets || [])].join(' ').toLowerCase();
  const bulletNorms = new Set((bullets || []).map((item) => normText(item)));
  for (const point of points) {
    const words = wordCount(point);
    if (words < 2 || words > 12) errors.push(`quick point length ${words}`);
    if (bulletNorms.has(normText(point))) errors.push('quick point copies a finding');
    if (point.length >= 24 && findingText.includes(point.toLowerCase())) {
      errors.push('quick point copies the findings text');
    }
  }
  return errors;
}

/**
 * Accept a model JSON object, or null when the shape is unusable.
 * Does not compare against the abstract; the caller does that.
 */
export function parseCardRewrite(text) {
  const raw = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  let data;
  try {
    data = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
  const headline = asHeadline(data.headline);
  const plainSummary = clip(data.plainSummary, 700);
  const sentences = splitSentences(plainSummary);
  const bullets = (Array.isArray(data.bullets) ? data.bullets : [])
    .map((item) => clip(String(item).replace(/[.!?]+$/, ''), 220))
    .filter((item) => item.length >= 8)
    .slice(0, 5);
  if (headline.length < 12 || headline.length > 140) return null;
  if (/^(this paper|the authors|researchers)\b/i.test(headline)) return null;
  if (/^(this paper|the authors|researchers)\b/i.test(plainSummary)) return null;
  if (sentences.length < 1 || sentences.length > 2) return null;
  if (plainSummary.length < 40) return null;
  if (bullets.length < 3) return null;
  const tags = normalizeTags(data.tags, `${headline} ${plainSummary} ${bullets.join(' ')}`);
  if (tags.length < MIN_TAGS) return null;
  const quickSummary = clip(data.quickSummary, 280);
  const quickPoints = (Array.isArray(data.quickPoints) ? data.quickPoints : [])
    .map((item) => clip(String(item).replace(/[.!?]+$/, ''), 80))
    .filter((item) => wordCount(item) >= 2 && wordCount(item) <= 12)
    .slice(0, 3);
  const card = { headline, plainSummary, bullets, tags, quickSummary, quickPoints };
  if (quickErrors(card, { plainSummary, bullets }).length) return null;
  return card;
}

function bulletize(sentences) {
  const items = [];
  for (const sentence of sentences) {
    const parts = sentence
      .split(/;\s+/)
      .map((part) => asHeadline(part))
      .filter((part) => part.length >= 12);
    items.push(...(parts.length > 1 ? parts : [asHeadline(sentence)]));
    if (items.length >= 5) break;
  }
  const unique = [];
  for (const item of items) {
    if (item && !unique.includes(item)) unique.push(item);
  }
  while (unique.length < 3 && unique[0]) unique.push(unique[unique.length - 1]);
  return unique.slice(0, 5);
}

/** Structured card used when no model key is set or a model reply is rejected. */
export function fallbackCard(title, abstract) {
  const text = cleanAbstract(abstract);
  const summary = extractiveSummary(text) || clip(text, 500);
  let sentences = splitSentences(summary).filter((sentence) => sentence.length >= 20);
  if (sentences.length === 0) sentences = splitSentences(text).filter((sentence) => sentence.length >= 20);
  if (sentences.length === 0) sentences = [clip(text || title, 240)];
  const plainSummary = sentences.slice(0, 2).join(' ');
  let headline = asHeadline(sentences[0] || title);
  const titleNorm = String(title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (headline.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() === titleNorm) {
    headline = asHeadline(sentences[1] || `Finding from ${title}`);
  }
  const bullets = bulletize(sentences);
  return {
    headline: headline || 'A finding from the abstract',
    plainSummary,
    bullets,
    ...fallbackQuick(bullets),
    tags: guessTags(`${title} ${text}`),
    summaryMode: 'extractive',
    provider: null,
  };
}

/** Short lines for the Quick tab when no model reply is available. */
function fallbackQuick(bullets) {
  const labels = ['First', 'Next', 'Also'];
  const quickPoints = labels.map((label, index) => {
    const words = String(bullets[index] || 'the abstract')
      .replace(/[.!?]+$/, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 6);
    const point = `${label}: ${words.join(' ')}`.replace(/\s+/g, ' ').trim();
    return wordCount(point) > 12 ? point.split(/\s+/).slice(0, 12).join(' ') : point;
  });
  return {
    quickSummary: 'A shorter telling of the same result follows.',
    quickPoints,
  };
}
