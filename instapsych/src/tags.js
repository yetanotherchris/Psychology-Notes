/** Controlled topic list. Card badges and the topic filter both use these ids. */
export const TAGS = [
  'attachment',
  'loneliness',
  'development',
  'clinical',
  'cognition',
  'social',
  'wellbeing',
  'emotion',
  'memory',
  'personality',
  'relationships',
  'neuroscience',
  'methods',
  'culture',
  'decision',
  'learning',
  'mental-health',
  'autism',
  'adhd',
  'psychiatry',
  'therapy',
  'personality-disorders',
  'psychosis',
  'depression',
  'anxiety',
  'perception',
  'language',
  'motivation',
  'health',
  'stress',
  'bias',
  'identity',
];

export const TAG_IDS = new Set(TAGS);

export const MIN_TAGS = 2;
export const MAX_TAGS = 6;

/** Visible chip text, without the leading #. Hyphens become spaces. */
export function tagLabel(id) {
  return String(id || '').replace(/-/g, ' ');
}
