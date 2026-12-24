import { expect, test } from 'vitest';
import { profileInput } from './profile.ts';

test.each([
  [
    { name: '  Maya ', lines: [' hi ', '', 'WATCH OUT!!!'] },
    { name: 'Maya', lines: ['hi', 'WATCH OUT!!!'] },
  ],
  [
    { name: 'مايا', lines: ['🦆'.repeat(60)] },
    { name: 'مايا', lines: ['🦆'.repeat(60)] },
  ],
  [
    { name: 'Ma\u0007y\u202ea', lines: ['one\ntwo'] },
    { name: 'Maya', lines: ['one two'] },
  ],
  [
    { name: '👨‍👩‍👧 crew', lines: [] },
    { name: '👨‍👩‍👧 crew', lines: [] },
  ],
])('test_profileInput_when_given_%j_cleans_it', (input, clean) => {
  expect(profileInput.parse(input)).toEqual(clean);
});

test.each([
  [{ name: '   ', lines: [] }],
  [{ name: '\u200b', lines: [] }],
  [{ name: 'x'.repeat(25), lines: [] }],
  [{ name: 'Maya', lines: ['x'.repeat(61)] }],
  [{ name: 'Maya', lines: Array.from({ length: 9 }, () => 'hi') }],
  [{ name: 'Maya', lines: [], role: 'owner' }],
  [{ name: 'Maya' }],
])('test_profileInput_when_given_%j_refuses', (input) => {
  expect(profileInput.safeParse(input).success).toBe(false);
});
