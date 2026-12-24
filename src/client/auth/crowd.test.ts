import { expect, test } from 'vitest';
import { around } from './crowd.ts';

const numbers = (count: number) => Array.from({ length: count }, (_, i) => i);

test.each([0, 1, 2, 5, 13, 20, 64])('test_around_when_there_are_%i_places_each_once', (count) => {
  const { above, left, right, below } = around(numbers(count));
  expect([...above, ...left, ...right, ...below]).toEqual(numbers(count));
});

test('test_around_when_the_villa_is_full_surrounds_the_logo', () => {
  const { above, left, right, below } = around(numbers(20));
  expect([above, left, right, below].map((side) => side.length)).toEqual([6, 4, 4, 6]);
});

test('test_around_when_there_are_too_many_keeps_the_sides_small', () => {
  const { left, right } = around(numbers(64));
  expect([left.length, right.length]).toEqual([4, 4]);
});
