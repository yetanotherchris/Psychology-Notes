import { splitSentences, tidyAbstract } from './text.js';

const RESULT_CUES = [
  'found',
  'finds',
  'finding',
  'show',
  'shows',
  'showed',
  'suggest',
  'suggests',
  'indicate',
  'indicates',
  'conclude',
  'concludes',
  'associated',
  'increase',
  'increased',
  'decrease',
  'decreased',
  'reduce',
  'reduced',
  'more likely',
  'less likely',
  'predict',
  'predicts',
  'improve',
  'improved',
  'benefit',
  'people',
  'children',
  'adults',
  'patients',
  'students',
  'evidence',
];

const METHOD_CUES = [
  'participants',
  'recruited',
  'were randomly',
  'randomized',
  'anova',
  'regression',
  'cronbach',
  'procedure',
  'we used',
  'sample of',
  'preregister',
  'were assigned',
  'questionnaire',
];

const THROAT_CLEARING = [
  'has long been',
  'in recent years',
  'growing body',
  'garnered',
  'extensive interest',
  'the present study',
  'this article reviews the',
];

function isRemovableParen(inner) {
  const text = inner.trim();
  if (!text) return true;
  if (/\bp\s*[<=>]/.test(text)) return true;
  if (/\b(?:d|r|β|b|t|F|OR|RR|SE|SD|CI|df|n|N|M)\s*[=<>]/.test(text)) return true;
  if (/\b[nN]\s*=\s*\d/.test(text)) return true;
  if (/\b(?:19|20)\d{2}\b/.test(text) && (/\bet al\b/i.test(text) || /\b[A-Z][a-z]+/.test(text))) {
    return text.length < 140;
  }
  return false;
}

export function stripNoise(sentence) {
  let text = sentence;
  let previous;
  do {
    previous = text;
    text = text.replace(/\(([^()]*)\)/g, (full, inner) => (isRemovableParen(inner) ? '' : full));
  } while (text !== previous);
  return tidyAbstract(text.replace(/\[(\d+\s*(?:[,–-]\s*\d+)*)\]/g, ''));
}

const DANGLING = /^(in contrast|however|moreover|furthermore|additionally|similarly|finally|specifically|notably|conversely|meanwhile|thus|therefore|here,)\b/i;

/** Drop publisher boilerplate that OpenAlex sometimes glues onto the abstract. */
export function cleanAbstract(text) {
  return tidyAbstract(
    String(text || '')
      .replace(/\s*\(PsycInfo Database Record\b[\s\S]*$/i, '')
      .replace(/\s*PsycInfo Database Record\b[\s\S]*$/i, '')
      .replace(/\s*\(c\)\s*\d{4}\s+APA\b[\s\S]*$/i, '')
      .replace(/\s*©[^.]{0,160}all rights reserved\.?/i, ''),
  );
}

function scoreSentence(sentence, index, total) {
  const lower = sentence.toLowerCase();
  let score = 0;
  if (index === 0) score += 0.8;
  if (index === total - 1) score += 1.1;
  if (DANGLING.test(sentence)) score -= 1.6;
  if (/psycinfo|all rights reserved|copyright/i.test(sentence)) score -= 5;
  for (const cue of RESULT_CUES) {
    if (lower.includes(cue)) score += 0.65;
  }
  for (const cue of METHOD_CUES) {
    if (lower.includes(cue)) score -= 0.9;
  }
  for (const cue of THROAT_CLEARING) {
    if (lower.includes(cue)) score -= 0.7;
  }
  const length = sentence.length;
  if (length < 45) score -= 1.4;
  else if (length < 70) score -= 0.3;
  if (length > 380) score -= 0.8;
  if (length >= 80 && length <= 260) score += 0.5;
  return score;
}

function ensurePeriod(sentence) {
  const text = sentence.trim();
  if (!text) return text;
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

function joinRows(rows) {
  return rows
    .slice()
    .sort((a, b) => a.index - b.index)
    .map((row) => row.sentence)
    .join(' ');
}

/**
 * Two or three sentences taken from the abstract, with citations and
 * test statistics removed. Returns null when there is nothing readable.
 */
export function extractiveSummary(abstract) {
  const text = cleanAbstract(abstract);
  if (!text || text.length < 80) return null;

  let sentences = splitSentences(text)
    .map(stripNoise)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length >= 40);

  if (sentences.length === 0) return null;
  if (sentences.length === 1 && sentences[0].includes(';') && sentences[0].length > 180) {
    const bits = sentences[0]
      .split(/;\s+/)
      .map((bit) => bit.trim())
      .filter((bit) => bit.length >= 40);
    if (bits.length >= 2) sentences = bits.slice(0, 4);
  }

  const ranked = sentences.map((sentence, index) => ({
    sentence: ensurePeriod(sentence),
    index,
    score: scoreSentence(sentence, index, sentences.length),
  }));
  const sorted = ranked.slice().sort((a, b) => b.score - a.score || a.index - b.index);
  const chosen = sorted.slice(0, Math.min(3, sorted.length));
  while (chosen.length > 2 && joinRows(chosen).length > 620) {
    let dropAt = 0;
    for (let i = 1; i < chosen.length; i += 1) {
      if (chosen[i].score < chosen[dropAt].score) dropAt = i;
    }
    chosen.splice(dropAt, 1);
  }
  if (chosen.length === 0) return null;
  const summary = joinRows(chosen);
  return summary.length >= 40 ? summary : null;
}

export { splitSentences };
