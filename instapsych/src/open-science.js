const OA_STATUS = new Set(['gold', 'green', 'hybrid', 'bronze', 'diamond', 'closed']);

function squash(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function firstUrl(text) {
  const match = String(text || '').match(/https?:\/\/[^\s)]+/i);
  return match ? match[0].replace(/[.,;]+$/, '') : null;
}

function sentenceWith(text, pattern) {
  const clean = squash(text);
  const parts = clean.split(/(?<=[.!?])\s+/);
  return parts.find((part) => pattern.test(part)) || null;
}

/**
 * Practice badges that the text itself states. A bare repository link is not
 * enough, because it does not say whether it is data, materials, or a registration.
 */
export function detectPractices(text, source = 'abstract') {
  const clean = squash(text);
  if (!clean) return { openData: null, openMaterials: null, preregistered: null };

  const preregSentence = sentenceWith(clean, /preregist|pre-regist|aspredicted\.org|clinicaltrials\.gov/i);
  const preregistered = preregSentence
    ? { evidence: preregSentence.slice(0, 180), url: firstUrl(preregSentence), source }
    : null;

  const dataSentence = sentenceWith(
    clean,
    /\bopen data\b|\bdata availability\b|\bdata (?:are|is|were|have been) (?:made )?(?:publicly )?(?:available|deposited|shared|posted)\b|\b(?:we|this paper|this article)\s+(?:present|release|introduce|provide)s?\b[^.]{0,160}\bpublic dataset\b/i,
  );
  const dataLink = sentenceWith(clean, /(osf\.io|zenodo\.org|github\.com)/i);
  const dataFromLink = dataLink && /\bdata\b/i.test(dataLink) && !/\bpreregist/i.test(dataLink) ? dataLink : null;
  const chosenData = dataSentence || dataFromLink;
  const openData = chosenData && !/\busing publicly available\b/i.test(chosenData)
    ? { evidence: chosenData.slice(0, 180), url: firstUrl(chosenData), source }
    : null;

  const materialsSentence = sentenceWith(
    clean,
    /\bopen materials\b|\bmaterials (?:are|is|were) available\b|\b(?:code|scripts) (?:are|is|were) available\b|\banalysis code\b/i,
  );
  const materialsLink = dataLink && /\b(materials|code|scripts)\b/i.test(dataLink) ? dataLink : null;
  const chosenMaterials = materialsSentence || materialsLink;
  const openMaterials = chosenMaterials
    ? { evidence: chosenMaterials.slice(0, 180), url: firstUrl(chosenMaterials), source }
    : null;

  return { openData, openMaterials, preregistered };
}

export function freeLocation(row = {}) {
  const pdf = row.pdf || row.pdf_url || null;
  const landing = row.landing || row.landing_page_url || null;
  const oa = row.oa_url || null;
  return pdf || landing || oa || null;
}

export function openAccessRecord(row = {}) {
  const status = String(row.status || row.oa_status || '').toLowerCase();
  const isOa = Boolean(row.is_oa ?? row.isOa);
  const normalized = OA_STATUS.has(status) ? status : (isOa ? null : 'closed');
  return {
    isOa,
    status: normalized,
    freeUrl: isOa ? freeLocation(row) : null,
    source: 'openalex',
  };
}

export function practiceErrors(practices, abstract = '') {
  const errors = [];
  if (!practices || typeof practices !== 'object') return ['open practices missing'];
  const clean = squash(abstract).toLowerCase();
  for (const key of ['openData', 'openMaterials', 'preregistered']) {
    const badge = practices[key];
    if (badge == null) continue;
    if (!badge.evidence || badge.source !== 'abstract' && badge.source !== 'full text') {
      errors.push(`${key} needs evidence`);
      continue;
    }
    if (badge.source === 'abstract' && !clean.includes(squash(badge.evidence).toLowerCase())) {
      errors.push(`${key} evidence is not in the abstract`);
    }
    if (badge.url && !/^https?:\/\//i.test(badge.url)) errors.push(`${key} url`);
  }
  return errors;
}

export function openAccessErrors(record) {
  const errors = [];
  if (!record || typeof record.isOa !== 'boolean') return ['open access missing'];
  if (record.isOa) {
    if (!['gold', 'green', 'hybrid', 'bronze', 'diamond'].includes(record.status)) {
      errors.push(`open access status ${record.status}`);
    }
  } else if (record.status && record.status !== 'closed') {
    errors.push(`closed paper status ${record.status}`);
  }
  if (record.freeUrl && !/^https?:\/\//i.test(record.freeUrl)) errors.push('free url');
  if (record.source !== 'openalex') errors.push('open access source');
  return errors;
}
