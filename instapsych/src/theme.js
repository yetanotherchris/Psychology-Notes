export function resolveTheme({ explicit, stored, systemDark }) {
  if (explicit && (stored === 'light' || stored === 'dark')) return stored;
  return systemDark ? 'dark' : 'light';
}
