import { expect, test } from 'vitest';
import { starterLook } from '../../shared/look.ts';
import type { Character } from '../../shared/schemas.ts';
import { announce, answerOf, saidNow, smallTalk, waitAfter } from './speech.ts';

const kofi: Character = { id: 'k', name: 'Kofi', lines: [], look: starterLook('k') };
const bruno: Character = {
  ...{ id: 'b', name: 'Bruno', lines: [] },
  look: { ...starterLook('b'), habit: 'shouter' },
};
const guests = [kofi, bruno];
const talk = { key: 'k', line: 'Two hats.', isAnswer: false };

test('test_saidNow_when_it_is_small_talk_shows_only_the_line', () => {
  expect(saidNow({ talk, pointed: null, guests })).toEqual({
    ...{ key: 'k', name: null, line: 'Two hats.', isShouted: false, isAngry: false },
  });
});

test('test_saidNow_when_it_is_an_answer_shows_the_name_too', () => {
  const answer = { ...talk, isAnswer: true };
  expect(saidNow({ talk: answer, pointed: null, guests })?.name).toBe('Kofi');
  expect(saidNow({ talk: answer, pointed: 'k', guests })?.line).toBe('Two hats.');
});

test('test_saidNow_when_a_mouse_is_on_somebody_shows_that_name_instead', () => {
  expect(saidNow({ talk, pointed: 'b', guests })).toMatchObject({ name: 'Bruno', line: '' });
  expect(saidNow({ talk, pointed: 'cat', guests })).toMatchObject({ name: 'The cat', line: '' });
});

test('test_saidNow_when_shouting_only_a_shouter_is_angry', () => {
  const shout = (key: string) => ({ key, line: 'WATCH OUT!!!', isAnswer: false });
  expect(saidNow({ talk: shout('k'), pointed: null, guests })).toMatchObject({
    ...{ isShouted: true, isAngry: false },
  });
  expect(saidNow({ talk: shout('b'), pointed: null, guests })).toMatchObject({
    ...{ isShouted: true, isAngry: true },
  });
});

test('test_saidNow_when_nobody_talks_is_nothing', () => {
  expect(saidNow({ talk: null, pointed: null, guests })).toBeNull();
  expect(saidNow({ talk: { ...talk, line: '' }, pointed: null, guests })).toBeNull();
});

test('test_announce_when_there_is_no_line_says_the_name', () => {
  expect(announce('Kofi', 'Two hats.')).toBe('Kofi: Two hats.');
  expect(announce('Kofi', '')).toBe('Kofi');
});

const at = (key: string, activity: 'talk' | 'tub' = 'talk') => ({ key, activity });
const chatty: Character = { ...kofi, lines: ['One.', 'Two.'] };
const first = <Thing>(things: readonly Thing[]) => things[0];

test('test_answerOf_when_asked_again_goes_on_with_the_next_line', () => {
  const answers = [0, 1, 2].map((count) => answerOf(at('k'), [chatty], count).line);
  expect(answers.slice(0, 2)).toEqual(['One.', 'Two.']);
  expect(answers[2]).not.toBe('One.');
  const everything = Array.from({ length: 20 }, (_, i) => answerOf(at('k'), [chatty], i).line);
  expect(everything.filter((line) => line === 'One.').length).toBeGreaterThan(1);
});

test('test_answerOf_when_there_is_nothing_to_say_is_only_a_name', () => {
  expect(answerOf(at('b', 'tub'), guests, 0)).toEqual({ key: 'b', line: '', isAnswer: true });
});

test('test_answerOf_when_it_is_the_cat_answers_like_one', () => {
  expect(answerOf(at('cat'), guests, 0).line).toBe('Mrrrp.');
});

test('test_smallTalk_when_somebody_just_talked_lets_another_one_talk', () => {
  const places = [at('k'), at('b')];
  expect(smallTalk(places, guests, talk, first)).toMatchObject({ key: 'b', isAnswer: false });
  expect(smallTalk(places, guests, null, first).key).toBe('k');
});

test('test_smallTalk_when_nobody_has_anything_to_say_is_silent', () => {
  expect(smallTalk([at('b', 'tub')], guests, null, first).line).toBe('');
  expect(smallTalk([], guests, null, first).line).toBe('');
});

test('test_waitAfter_when_somebody_was_asked_leaves_time_to_read', () => {
  expect(waitAfter(talk)).toBe(3_200);
  expect(waitAfter({ ...talk, isAnswer: true })).toBeGreaterThan(3_200);
  expect(waitAfter(null)).toBeLessThan(1_000);
});
