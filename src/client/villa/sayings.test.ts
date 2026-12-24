import { expect, test } from 'vitest';
import { VILLA } from '../../scenes/villa/layout.ts';
import type { Activity } from '../../scenes/villa/routes.ts';
import type { Place } from '../../scenes/villa/routine.ts';
import { activityLabel, isShouted, sayingsFor } from './sayings.ts';

const LINES = ['The roof has the best view.', 'CANNONBALL!!!'];
const ACTIVITIES: Activity[] = [
  ...new Set(Object.values(VILLA.spots).map(({ activity }) => activity)),
  ...(['drink', 'walk'] as const),
];

const placeWith = (activity: Activity): Place => ({
  ...{ key: 'a', x: 0, y: 0, height: 30, activity, spot: null, splash: null },
  ...{ isHidden: false, isSwimming: false, isFlipped: false, isTipsy: false, isWalking: false },
});

test.each(ACTIVITIES.filter((activity) => activity !== 'tub'))(
  'test_sayingsFor_when_doing_%s_adds_something_to_their_own_lines',
  (activity) => {
    const sayings = sayingsFor(placeWith(activity), LINES);
    expect(sayings.slice(0, LINES.length)).toEqual(LINES);
    expect(sayings.length).toBeGreaterThan(LINES.length);
  },
);

test('test_sayingsFor_when_in_the_hot_tub_says_only_their_own_lines', () => {
  expect(sayingsFor(placeWith('tub'), LINES)).toEqual(LINES);
  expect(sayingsFor(placeWith('tub'), [])).toEqual([]);
});

test('test_activityLabel_when_playing_polo_says_so', () => {
  expect(activityLabel('polo')).toBe('playing water polo');
});

test('test_activityLabel_when_asked_for_everything_never_repeats', () => {
  const labels = ACTIVITIES.map(activityLabel);
  expect(new Set(labels).size).toBe(ACTIVITIES.length);
});

test.each([
  ['WATCH OUT!!!', true],
  ['Hello!', false],
  ['!!! what', false],
])('test_isShouted_when_line_is_%s_is_%s', (line, shouted) =>
  expect(isShouted(line)).toBe(shouted),
);
