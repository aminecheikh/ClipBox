import { expect, test } from 'vitest';
import { starterLook } from '../../shared/look.ts';
import type { Character } from '../../shared/schemas.ts';
import { greetingFor, pickGuests } from './guests.ts';

const character = (id: string): Character => ({
  ...{ id, name: `Friend ${id}`, lines: [], look: { ...starterLook(id), hair: colorOf(id) } },
});
const colorOf = (id: string) => `#${Number(id).toString(16).padStart(6, '0')}`;
const crowd = (size: number) => Array.from({ length: size }, (_, i) => character(`${i}`));

test('test_pickGuests_when_everybody_fits_keeps_all_in_order', () => {
  expect(pickGuests(crowd(20), ['19'])).toEqual(crowd(20));
});

test('test_pickGuests_when_there_are_too_many_always_keeps_the_ones_that_matter', () => {
  const guests = pickGuests(crowd(60), ['59', '40']);
  expect(guests).toHaveLength(20);
  expect(guests.map(({ id }) => id)).toEqual([...crowd(18).map(({ id }) => id), '40', '59']);
});

test('test_greetingFor_when_right_one_was_tapped_says_they_made_it', () => {
  expect(greetingFor(character('3').look, crowd(5), '3')).toEqual({ key: '3', line: 'I made it!' });
});

test('test_greetingFor_when_another_one_was_tapped_lets_that_one_say_it', () => {
  expect(greetingFor(character('1').look, crowd(5), '3')).toEqual({
    key: '1',
    line: "Nice try, but you're not that one.",
  });
});

test('test_greetingFor_when_somebody_looks_just_like_me_believes_me', () => {
  const twins = [character('1'), { ...character('2'), look: character('1').look }];
  expect(greetingFor(character('1').look, twins, '2')?.key).toBe('2');
});

test('test_greetingFor_when_game_was_skipped_or_character_is_gone_says_nothing', () => {
  expect(greetingFor(null, crowd(5), '3')).toBeNull();
  expect(greetingFor(character('9').look, crowd(5), '3')).toBeNull();
});

test('test_greetingFor_when_i_have_a_habit_visitors_cannot_see_still_finds_me', () => {
  const me: Character = { ...character('3'), look: { ...character('3').look, habit: 'climber' } };
  expect(greetingFor(character('3').look, [character('1'), me], '3')?.line).toBe('I made it!');
});
