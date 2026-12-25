import { expect, test } from 'vitest';
import { lookSchema, starterLook } from './look.ts';

test('test_starterLook_when_seed_repeats_gives_same_valid_look', () => {
  expect(starterLook('a')).toEqual(starterLook('a'));
  const looks = Array.from({ length: 200 }, (_, i) => starterLook(`${i}`));
  for (const look of looks) expect(lookSchema.safeParse(look).success).toBe(true);
  expect(new Set(looks.map((look) => JSON.stringify(look))).size).toBeGreaterThan(100);
  expect(looks.some((look) => look.habit)).toBe(false);
});

const mark = [0, 0, 1, 1, '#ffffff'];

test.each([
  [{ hair: 'red' }],
  [{ hair: '#FFFFFF' }],
  [{ leg: 9 }],
  [{ style: 'helmet' }],
  [{ extra: 1 }],
  [{ habit: 'sleeper' }],
  [{ marks: [[0, 0, 0, 1, '#ffffff']] }],
  [{ marks: [[0.5, 0, 1, 1, '#ffffff']] }],
  [{ marks: Array.from({ length: 25 }, () => mark) }],
  [{ face: Array.from({ length: 5 }, () => ({ part: 'cap' })) }],
])('test_lookSchema_when_given_%j_refuses', (change) => {
  expect(lookSchema.safeParse({ ...starterLook('a'), ...change }).success).toBe(false);
});

test('test_lookSchema_when_everything_is_used_accepts', () => {
  const full = {
    ...starterLook('a'),
    ...{ shoes: '#ffffff', jacket: '#112233', swim: '#445566', open: true, grin: true },
    face: [{ part: 'shades', color: '#101010' }, { part: 'beard' }],
    marks: Array.from({ length: 24 }, () => mark),
    faceMarks: [[-9, -9, 24, 24, '#ffffff']],
    habit: 'climber',
  };
  expect(lookSchema.parse(full)).toEqual(full);
});
