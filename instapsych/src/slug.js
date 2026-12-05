export function slugify(text) {
  const base = String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)
    .replace(/-+$/g, '');
  return base || 'paper';
}

function uniqueSlug(preferred, paper, used) {
  let slug = preferred || slugify(paper.headline);
  if (!used.has(slug)) return slug;
  const suffix = String(paper.id || '').replace(/[^a-z0-9]/gi, '').toLowerCase().slice(-6);
  slug = `${slugify(paper.headline)}-${suffix || '2'}`.replace(/-+/g, '-');
  let n = 2;
  while (used.has(slug)) {
    slug = `${slugify(paper.headline)}-${n}`;
    n += 1;
  }
  return slug;
}

/** Keep an existing slug when it is still unique. Otherwise mint one from the headline. */
export function assignSlugs(papers) {
  const used = new Set();
  return papers.map((paper) => {
    const current = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(paper.slug || '') ? paper.slug : '';
    const slug = uniqueSlug(current && !used.has(current) ? current : '', paper, used);
    used.add(slug);
    return { ...paper, slug };
  });
}
