import { expect, test } from 'vitest';
import { isSameName } from './same-name.ts';

test.each([
  ['zoe', 'Zoë'],
  ['MAYA', 'Maya'],
  ['  maya ', 'Maya'],
  ['maya', 'Maya Lou'],
  ['maya lou', 'Maya Lou'],
  ['mayalou', 'Maya  Lou'],
  ['Ma ya', 'Maya'],
  ['lukasz', 'Łukasz'],
  ['مايا', 'مايا'],
  ['مايا', 'مَايا'],
  ['\u202bمايا\u202c', 'مايا'],
  ['🦆', '🦆'],
])('test_isSameName_when_%s_and_%s_accepts', (typed, name) =>
  expect(isSameName(typed, name)).toBe(true),
);

test.each([
  ['', 'Maya'],
  ['   ', 'Maya'],
  ['\u200b', '\u200b🦆'],
  ['May', 'Maya'],
  ['Maya', 'May'],
  ['Lou', 'Maya Lou'],
  ['Maya Lee', 'Maya Lou'],
  ['🦆', '🐸'],
])('test_isSameName_when_%s_and_%s_refuses', (typed, name) =>
  expect(isSameName(typed, name)).toBe(false),
);
