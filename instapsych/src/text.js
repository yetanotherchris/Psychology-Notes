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
