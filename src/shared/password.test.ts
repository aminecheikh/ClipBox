import { expect, test } from 'vitest';
import { passwordProblem, suggestPassword } from './password.ts';

test.each([
  ['elevenchars', 'short'],
  ['twelve chars', null],
  ['🦆'.repeat(11), 'short'],
  ['x'.repeat(201), 'long'],
  ['Password1234', 'common'],
  ['aaaaaaaaaaaa', 'common'],
])('test_passwordProblem_when_%s_returns_%s', (password, problem) => {
  expect(passwordProblem(password)).toBe(problem);
});

test('test_suggestPassword_when_called_joins_four_words', () => {
  expect(suggestPassword(['duck', 'pool', 'sun'], (limit) => limit - 1)).toBe('sun sun sun sun');
});

test('test_suggestPassword_when_random_reaches_every_word_and_stays_in_range', () => {
  const words = ['duck', 'pool', 'sun'];
  const seen = new Set(Array.from({ length: 100 }, () => suggestPassword(words).split(' ')).flat());
  expect([...seen].sort()).toEqual(words);
});
