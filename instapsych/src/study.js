import { splitSentences } from './summary.js';

const APPROACH_LABEL = {
  quantitative: 'Quantitative',
  qualitative: 'Qualitative',
  mixed: 'Mixed',
  'review-meta-analysis': 'Review',
  theoretical: 'Theoretical',
};

const DESIGN_LABEL = {
  'meta-analysis': 'Meta-analysis',
  'systematic review': 'Systematic review',
  'experiment/RCT': 'Experiment',
  'quasi-experimental': 'Quasi-experimental',
  longitudinal: 'Longitudinal',
  'case study': 'Case study',
  'qualitative interviews': 'Interviews',
  'computational/modelling': 'Computational',
  'correlational/cross-sectional': 'Cross-sectional',
  theoretical: 'Theoretical',
};

function squash(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function parseNumber(raw) {
  const digits = String(raw || '').replace(/,/g, '');
  if (!/^\d+$/.test(digits)) return null;
  const value = Number(digits);
  if (!Number.isFinite(value) || value < 5 || value > 100000000) return null;
  if (value >= 1900 && value <= 2035) return null;
  return value;
}

function formatNumber(value) {
  return value.toLocaleString('en-US');
}

function windowHas(text, needle) {
  return squash(text).toLowerCase().includes(squash(needle).toLowerCase());
}

function collectNumbers(text, pattern) {
  const found = [];
  for (const match of text.matchAll(pattern)) {
    const value = parseNumber(match[1]);
    if (value == null) continue;
    const evidence = squash(text.slice(Math.max(0, match.index - 40), match.index + match[0].length + 50)).slice(0, 160);
    if (!windowHas(evidence, match[0])) continue;
    found.push({ value, evidence, raw: match[0] });
  }
  return found;
}

function unique(items) {
  const seen = new Set();
  return items.filter((item) => {
    if (seen.has(item.value)) return false;
    seen.add(item.value);
    return true;
  });
}

function detectApproach(text) {
  const review = text.match(/\b(?:meta-analys[ie]s|systematic review|literature review|narrative review|scoping review|this review)\b/i);
  if (review) return { value: 'review-meta-analysis', evidence: squash(review[0]) };
  const mixed = text.match(/\bmixed[- ]methods\b/i)
    || (/\bqualitative\b/i.test(text) && /\bquantitative\b/i.test(text) ? { 0: 'qualitative and quantitative' } : null);
  if (mixed) return { value: 'mixed', evidence: squash(mixed[0]) };
  const qualitative = text.match(/\b(?:qualitative (?:study|analysis|research)|thematic analysis|semi-structured interviews)\b/i);
  if (qualitative) return { value: 'qualitative', evidence: squash(qualitative[0]) };
  const theoretical = text.match(/\b(?:theoretical|commentary|this essay|conceptual analysis)\b/i);
  if (theoretical && !/\b[Nn]\s*=\s*\d/.test(text)) {
    return { value: 'theoretical', evidence: squash(theoretical[0]) };
  }
  const quantitative = text.match(/\b(?:experiment(?:s|al)?|participants|survey|regression|anova|[Nn]\s*=\s*\d|Cohen'?s\s+d|statistically significant)\b/i);
  if (quantitative) return { value: 'quantitative', evidence: squash(quantitative[0]) };
  return null;
}

function detectDesign(text) {
  const rules = [
    ['meta-analysis', /\bmeta-analys[ie]s\b/i],
    ['systematic review', /\bsystematic review\b/i],
    ['experiment/RCT', /\brandomi[sz]ed(?: controlled)?(?: trial)?\b|\bRCT\b|\brandomly assigned\b/i],
    ['quasi-experimental', /\bquasi-experiment\w*/i],
    ['longitudinal', /\blongitudinal\b|\bfollowed for\b|\bpanel study\b/i],
    ['case study', /\bcase study\b/i],
    ['qualitative interviews', /\binterviews?\b/i],
    ['computational/modelling', /\b(?:computational model|agent-based|simulations?)\b/i],
    ['correlational/cross-sectional', /\bcross-sectional\b|\bcorrelational\b/i],
    ['experiment/RCT', /\bexperiments?\b/i],
    ['theoretical', /\btheoretical\b|\bcommentary\b/i],
  ];
  const hits = [];
  for (const [value, pattern] of rules) {
    const match = text.match(pattern);
    if (match && !hits.some((hit) => hit.value === value)) {
      hits.push({ value, evidence: squash(match[0]) });
    }
    if (hits.some((hit) => hit.value === 'meta-analysis' || hit.value === 'systematic review')) break;
    if (hits.length === 2) break;
  }
  return hits;
}

function detectParticipants(text) {
  const ns = unique([
    ...collectNumbers(text, /\b[Nn]\s*=\s*([0-9][0-9,]*)/g),
    ...collectNumbers(text, /\b([0-9][0-9,]*)\s+(?:participants|adults|students|children|patients|people|women|men|adolescents|respondents|families|users)\b/gi),
  ]);
  const ks = unique([
    ...collectNumbers(text, /\bk\s*=\s*([0-9][0-9,]*)/gi),
    ...collectNumbers(text, /\b([0-9][0-9,]*)\s+studies\b/gi),
  ]);
  if (!ns.length && !ks.length) return null;
  const n = ns.length === 1 ? ns[0].value : null;
  const k = ks.length === 1 ? ks[0].value : null;
  const bits = [];
  if (k != null) bits.push(`k=${formatNumber(k)}`);
  else if (ks.length > 1) bits.push(ks.map((item) => `k=${formatNumber(item.value)}`).join('; '));
  if (n != null) bits.push(`N=${formatNumber(n)}`);
  else if (ns.length) bits.push(ns.map((item) => `N=${formatNumber(item.value)}`).join('; '));
  const evidence = [...ks, ...ns].map((item) => item.raw).join(' | ');
  return { n, k, label: bits.join(' · '), evidence };
}

function detectEffect(text) {
  const patterns = [
    ['d', /\b(?:Cohen'?s\s+)?d\s*=\s*(-?\d*\.\d+)/i],
    ['g', /\b(?:Hedges'?\s*)?g\s*=\s*(-?\d*\.\d+)/i],
    ['r', /\br\s*=\s*(-?\d*\.\d+)/i],
    ['OR', /\bOR\s*=\s*(\d*\.\d+)/i],
    ['β', /\b(?:β|beta)\s*=\s*(-?\d*\.\d+)/i],
  ];
  for (const [type, pattern] of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const evidence = squash(text.slice(Math.max(0, match.index - 30), match.index + match[0].length + 20));
    return { type, value: match[1], label: `${type}=${match[1]}`, evidence };
  }
  return null;
}

function detectSignificance(text) {
  const match = text.match(/\bp\s*(<|>|≤|≥|=)\s*(\.?\d*\.?\d+)/i)
    || text.match(/\bps\s*(<|>|≤|≥|=)\s*(\.?\d*\.?\d+)/i);
  if (match) {
    const label = `p${match[1]}${match[2].startsWith('.') ? match[2] : match[2]}`;
    const evidence = squash(text.slice(Math.max(0, match.index - 20), match.index + match[0].length + 16));
    return { label: squash(match[0]).replace(/\s+/g, ''), evidence };
  }
  const words = text.match(/\b(?:not significant|nonsignificant|non-significant)\b/i);
  if (words) return { label: 'not significant', evidence: squash(words[0]) };
  return null;
}

function missing(label, source = 'not reported') {
  return { label, source, evidence: '' };
}

/**
 * Study details taken only from explicit phrases. Numbers that are not printed
 * in the text are left unset.
 */
export function extractStudyDetails(text, source = 'abstract') {
  const clean = squash(text);
  const approachHit = detectApproach(clean);
  const designs = detectDesign(clean);
  const participants = detectParticipants(clean);
  const effect = detectEffect(clean);
  const significance = detectSignificance(clean);
  const na = approachHit && (approachHit.value === 'review-meta-analysis' || approachHit.value === 'theoretical');

  const approach = approachHit
    ? { value: approachHit.value, label: APPROACH_LABEL[approachHit.value], source, evidence: approachHit.evidence }
    : { value: null, ...missing('Not reported') };

  const design = designs.length
    ? {
      value: designs.map((hit) => hit.value).join(' · '),
      label: designs.map((hit) => DESIGN_LABEL[hit.value]).join(' · '),
      source,
      evidence: designs.map((hit) => hit.evidence).join(' | '),
    }
    : { value: null, ...missing(na ? 'N/A' : 'Not reported', na ? source : 'not reported'), evidence: na ? approach.evidence : '' };

  const unitHit = participants
    ? detectSampleUnit(clean, { ignoreStudies: participants.k != null || /\bk\s*=/.test(participants.label) })
    : null;
  const participantField = participants
    ? {
      ...participants,
      source,
      sampleUnit: unitHit?.unit || null,
      ...(unitHit ? { sampleUnitEvidence: unitHit.evidence } : {}),
    }
    : {
      n: null,
      k: null,
      sampleUnit: null,
      ...missing(na ? 'N/A' : 'Not reported', na ? source : 'not reported'),
      evidence: na ? approach.evidence : '',
    };

  const effectField = effect
    ? { ...effect, source }
    : { type: null, value: null, ...missing(na ? 'N/A' : 'Not reported', na ? source : 'not reported'), evidence: na ? approach.evidence : '' };

  const significanceField = significance
    ? { label: significance.label, source, evidence: significance.evidence }
    : { ...missing(na ? 'N/A' : 'Not reported', na ? source : 'not reported'), evidence: na ? approach.evidence : '' };

  return {
    approach,
    participants: participantField,
    design,
    effectSize: effectField,
    significance: significanceField,
  };
}

const APPROACH_CHIP = {
  quantitative: 'Quantitative',
  qualitative: 'Qualitative',
  mixed: 'Mixed methods',
  'review-meta-analysis': 'Review or meta-analysis',
  theoretical: 'Theoretical',
};

const DESIGN_CHIP = {
  ...DESIGN_LABEL,
  'computational/modelling': 'Computational model',
};

const EFFECT_NAME = {
  d: "Cohen's d",
  g: "Hedges' g",
  r: 'correlation',
  OR: 'odds ratio',
  'β': 'beta',
};

function shown(field) {
  return Boolean(field?.label) && !['Not reported', 'N/A'].includes(field.label);
}

const SAMPLE_UNITS = new Set(['panels', 'experiments', 'studies', 'samples']);

/**
 * A unit word is stored only when the abstract prints one numbered phrase
 * such as "three experiments" or "two studies". Several different unit
 * words, or none, leave the field empty. "studies" is skipped when the
 * paper already counts meta-analysis studies with k, so that count is not
 * reused as the name of the participant groups.
 */
export function detectSampleUnit(text, { ignoreStudies = false } = {}) {
  const clean = squash(text);
  const count = '(?:two|three|four|five|six|seven|eight|nine|ten|\\d+)';
  const families = [
    ['panels', 'panels'],
    ['experiments', 'experiments'],
    ['studies', 'studies'],
    ['samples', 'samples'],
  ];
  const hits = [];
  for (const [unit, word] of families) {
    if (ignoreStudies && unit === 'studies') continue;
    const match = clean.match(new RegExp(`\\b${count}\\s+(?:[a-z]+\\s+){0,4}${word}\\b`, 'i'));
    if (match) hits.push({ unit, evidence: squash(match[0]) });
  }
  return hits.length === 1 ? hits[0] : null;
}

function readCounts(label, pattern) {
  return [...String(label).matchAll(pattern)].map((match) => Number(match[1].replace(/,/g, '')));
}

function formatCountList(numbers, noun, unit) {
  const labels = numbers.map(formatNumber);
  if (labels.length === 1) return `${labels[0]} ${noun}`;
  const kind = unit || (noun === 'participants' ? 'samples' : 'groups');
  const listed = labels.length === 2
    ? `${labels[0]} and ${labels[1]}`
    : `${labels.slice(0, -1).join(', ')} and ${labels.at(-1)}`;
  const sentence = `${numbers.length} ${kind}: ${listed} ${noun}`;
  if (numbers.length <= 3 && sentence.length <= 48) return sentence;
  const total = numbers.reduce((sum, value) => sum + value, 0);
  return `${numbers.length} ${kind}: ${formatNumber(total)} ${noun} total`;
}

function participantChip(field) {
  const label = String(field.label);
  const studies = readCounts(label, /\bk\s*=\s*([0-9][0-9,]*)/g);
  const participants = readCounts(label, /\bN\s*=\s*([0-9][0-9,]*)/g);
  const unit = SAMPLE_UNITS.has(field.sampleUnit) ? field.sampleUnit : '';
  const bits = [];
  if (studies.length) bits.push(formatCountList(studies, 'studies'));
  if (participants.length) bits.push(formatCountList(participants, 'participants', participants.length > 1 ? unit : ''));
  return bits.length ? bits.join(' · ') : label;
}

export function participantSummary(field) {
  if (!field?.label || field.label === 'Not reported' || field.label === 'N/A') {
    return field?.label || 'Not reported';
  }
  return participantChip(field);
}

function designChip(field) {
  if (!field.value) return field.label;
  return field.value.split(' · ').map((value) => DESIGN_CHIP[value] || value).join(' · ');
}

function effectChip(field) {
  if (field.type && field.value != null && field.value !== '') {
    return `${EFFECT_NAME[field.type] || field.type} = ${field.value}`;
  }
  return field.label;
}

function significanceChip(field) {
  if (/^not significant$/i.test(field.label)) return 'Not significant';
  return field.label;
}

function approachChip(field) {
  return APPROACH_CHIP[field.value] || field.label;
}

export function rawChipParts(details) {
  if (!details) return [];
  const parts = [];
  if (shown(details.approach)) parts.push(approachChip(details.approach));
  if (shown(details.participants)) parts.push(participantChip(details.participants));
  if (shown(details.design)) parts.push(designChip(details.design));
  if (shown(details.effectSize)) parts.push(effectChip(details.effectSize));
  if (shown(details.significance)) parts.push(significanceChip(details.significance));
  return parts;
}

export function studyChipParts(details) {
  const seen = new Set();
  return rawChipParts(details).filter((part) => {
    const key = part.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function chipKey(value) {
  return squash(value).toLowerCase();
}

/**
 * Drop a design chip that repeats the approach chip, and drop a repeated
 * design segment. The findings row then says N/A (review or theoretical)
 * or Not reported, so the stored labels do not render twice.
 */
export function normalizeStudyDetails(details) {
  if (!details) return details;
  const next = {
    ...details,
    approach: details.approach ? { ...details.approach } : details.approach,
    participants: details.participants ? { ...details.participants } : details.participants,
    design: details.design ? { ...details.design } : details.design,
    effectSize: details.effectSize ? { ...details.effectSize } : details.effectSize,
    significance: details.significance ? { ...details.significance } : details.significance,
  };
  if (!shown(next.design)) return next;
  const approachText = shown(next.approach) ? approachChip(next.approach) : '';
  const approachKey = chipKey(approachText);
  const segments = String(next.design.value || '').split(' · ').map((part) => part.trim()).filter(Boolean);
  if (!segments.length) {
    if (approachKey && chipKey(next.design.label) === approachKey) {
      next.design = collapsedDesign(next.approach);
    }
    return next;
  }
  const seen = new Set();
  const kept = [];
  for (const value of segments) {
    const label = DESIGN_CHIP[value] || value;
    const key = chipKey(label);
    if (approachKey && key === approachKey) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(value);
  }
  if (!kept.length) {
    next.design = collapsedDesign(next.approach);
    return next;
  }
  if (kept.length !== segments.length) {
    next.design = {
      ...next.design,
      value: kept.join(' · '),
      label: kept.map((value) => DESIGN_LABEL[value] || value).join(' · '),
    };
  }
  return next;
}

function collapsedDesign(approach) {
  const na = approach?.value === 'theoretical' || approach?.value === 'review-meta-analysis';
  return {
    value: null,
    label: na ? 'N/A' : 'Not reported',
    source: na ? (approach?.source || 'abstract') : 'not reported',
    evidence: na ? (approach?.evidence || '') : '',
  };
}

export function duplicateChipErrors(details) {
  const seen = new Set();
  const errors = [];
  for (const part of rawChipParts(details)) {
    const key = chipKey(part);
    if (seen.has(key)) errors.push(`duplicate chip "${part}"`);
    seen.add(key);
  }
  return errors;
}

export function duplicateTagErrors(tags) {
  const seen = new Set();
  const errors = [];
  for (const tag of tags || []) {
    const key = String(tag).trim().toLowerCase();
    if (!key) continue;
    if (seen.has(key)) errors.push(`duplicate tag ${key}`);
    seen.add(key);
  }
  return errors;
}

function numberInEvidence(value, evidence) {
  if (value == null) return true;
  const digits = String(value).replace(/,/g, '');
  const evidenceDigits = String(evidence || '').replace(/,/g, '');
  return evidenceDigits.includes(digits);
}

export function studyErrors(details, abstract = '') {
  const errors = [];
  if (!details) return ['study details missing'];
  const clean = squash(abstract).toLowerCase();
  for (const key of ['approach', 'participants', 'design', 'effectSize', 'significance']) {
    const field = details[key];
    if (!field || !field.label || !field.source) {
      errors.push(`${key} missing`);
      continue;
    }
    if (!['abstract', 'full text', 'not reported'].includes(field.source)) errors.push(`${key} source`);
    if (field.label === 'Not reported' && field.source !== 'not reported') errors.push(`${key} not reported source`);
    if (field.source === 'abstract' && field.evidence) {
      const parts = String(field.evidence).split(' | ').map((part) => squash(part).toLowerCase()).filter(Boolean);
      if (parts.some((part) => !clean.includes(part))) errors.push(`${key} evidence is not in the abstract`);
    }
  }
  const participants = details.participants || {};
  if (!numberInEvidence(participants.n, participants.evidence)) errors.push('participant n is not in the evidence');
  if (!numberInEvidence(participants.k, participants.evidence)) errors.push('participant k is not in the evidence');
  if (!Object.prototype.hasOwnProperty.call(participants, 'sampleUnit')) errors.push('sampleUnit missing');
  if (participants.sampleUnit != null) {
    if (!SAMPLE_UNITS.has(participants.sampleUnit)) errors.push('sampleUnit');
    const evidence = squash(participants.sampleUnitEvidence).toLowerCase();
    if (!evidence || !evidence.includes(participants.sampleUnit) || (clean && !clean.includes(evidence))) {
      errors.push('sampleUnit evidence is not in the abstract');
    }
  }
  if (details.effectSize?.value && !numberInEvidence(String(details.effectSize.value).replace(/^\./, '0.'), details.effectSize.evidence)
    && !String(details.effectSize.evidence || '').includes(String(details.effectSize.value))) {
    errors.push('effect size is not in the evidence');
  }
  if (details.significance?.source === 'abstract' && /p[<=>≤≥]/i.test(details.significance.label || '')) {
    const compact = details.significance.label.replace(/\s+/g, '');
    const evidence = String(details.significance.evidence || '').replace(/\s+/g, '');
    if (!evidence.includes(compact.replace('p', 'p')) && !evidence.toLowerCase().includes(compact.toLowerCase())) {
      errors.push('p value is not in the evidence');
    }
  }
  const sentences = splitSentences(abstract);
  if (!sentences) errors.push('abstract');
  return errors;
}
