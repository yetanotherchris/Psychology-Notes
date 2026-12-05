export function searchTokens(query) {
  return String(query || '').toLowerCase().match(/[a-z0-9]+/g) || [];
}

export function paperHaystack(paper) {
  return [
    paper.headline,
    paper.quickSummary,
    ...(paper.quickPoints || []),
    paper.plainSummary,
    paper.summary,
    ...(paper.bullets || []),
    paper.title,
    paper.abstract,
    ...(paper.tags || []),
    paper.journal,
  ].filter(Boolean).join('\n').toLowerCase();
}

/** Every word in the query must appear. An empty query matches everything. */
export function matchesQuery(paper, query) {
  const tokens = searchTokens(query);
  if (!tokens.length) return true;
  const haystack = paperHaystack(paper);
  return tokens.every((token) => haystack.includes(token));
}
