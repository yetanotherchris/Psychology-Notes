import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveTheme } from '../src/theme.js';

test('the theme follows the system until the visitor chooses', () => {
  assert.equal(resolveTheme({ explicit: false, stored: 'dark', systemDark: false }), 'light');
  assert.equal(resolveTheme({ explicit: false, stored: '', systemDark: true }), 'dark');
  assert.equal(resolveTheme({ explicit: true, stored: 'light', systemDark: true }), 'light');
  assert.equal(resolveTheme({ explicit: true, stored: 'dark', systemDark: false }), 'dark');
  assert.equal(resolveTheme({ explicit: true, stored: 'nope', systemDark: false }), 'light');
});
