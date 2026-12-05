import site from '../config/site.json' with { type: 'json' };

export const SITE_URL = String(site.siteUrl || '').replace(/\/$/, '');
export const SITE_NAME = site.name || 'InstaPsych';
export const SITE_TAGLINE = site.tagline || 'The latest papers from psychology journals';

export function siteUrl(path = '/') {
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${suffix}`;
}
