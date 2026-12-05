const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatTitle(title) {
  return String(title || '').replace(/([a-z0-9])\.\s*$/, '$1');
}

export function formatAuthors(authors) {
  const names = (authors || []).filter(Boolean);
  if (names.length === 0) return '';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  if (names.length === 3) return `${names[0]}, ${names[1]}, and ${names[2]}`;
  return `${names[0]}, ${names[1]}, and ${names.length - 2} others`;
}

export function formatIssueDate(published) {
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(String(published || ''));
  if (!match) return '';
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return match[1];
  const day = Number(match[3]);
  return day ? `${day} ${month} ${match[1]}` : `${month} ${match[1]}`;
}

export function formatCitations(count) {
  const value = Number(count) || 0;
  if (value <= 0) return '';
  const label = value === 1 ? 'citation' : 'citations';
  return `${value.toLocaleString('en-US')} ${label}`;
}

export function safeColor(color) {
  return /^#[0-9a-fA-F]{6}$/.test(color || '') ? color : '#8d8376';
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
