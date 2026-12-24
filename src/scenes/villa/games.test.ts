import { expect, test } from 'vitest';
import { ballAt } from './games.ts';
import { VILLA } from './layout.ts';
import type { Place } from './routine.ts';

const playing = (spot: string): Place => {
  const { x, y, activity } = VILLA.spots[spot]!;
  return {
    ...{ key: `at ${spot}`, spot, x, y, activity, height: 30, splash: null, isWalking: false },
    ...{ isHidden: false, isSwimming: false, isFlipped: false, isTipsy: false },
  };
};

test.each([
  ['polo', []],
  ['polo', ['polo1']],
  ['polo', ['polo1', 'volley1', 'volley2']],
  ['volley', ['volley4', 'polo1', 'polo2', 'lounger1']],
] as const)('test_ballAt_when_%s_has_%j_is_null', (game, spots) => {
  expect(ballAt(spots.map(playing), game, 3)).toBeNull();
});

test('test_ballAt_when_a_player_is_still_walking_leaves_them_out', () => {
  const late: Place = { ...playing('polo2'), activity: 'walk', spot: null };
  expect(ballAt([playing('polo1'), late], 'polo', 3)).toBeNull();
});

test.each([
  ['polo', ['polo1', 'polo2', 'polo3', 'polo4']],
  ['volley', ['volley1', 'volley2', 'volley3', 'volley4']],
  ['volley', ['volley2', 'volley3']],
] as const)('test_ballAt_when_%s_has_%j_goes_from_player_to_player', (game, spots) => {
  const places = spots.map(playing);
  const throwers = new Set<string>();
  for (let t = 0; t < 30; t += 0.1) {
    const ball = ballAt(places, game, t)!;
    expect(ball.from).not.toBe(ball.to);
    expect(ball.share).toBeGreaterThanOrEqual(0);
    expect(ball.share).toBeLessThanOrEqual(1);
    expect(ball.y).toBeLessThan(ball.floor);
    throwers.add(ball.from);
  }
  expect(throwers.size).toBe(spots.length);
});

test('test_ballAt_when_a_throw_ends_the_next_one_starts_at_the_same_hands', () => {
  const places = ['volley1', 'volley2', 'volley3', 'volley4'].map(playing);
  for (let t = 0; t < 30; t += 0.02) {
    const [now, next] = [ballAt(places, 'volley', t)!, ballAt(places, 'volley', t + 0.02)!];
    expect(Math.hypot(next.x - now.x, next.y - now.y)).toBeLessThan(6);
    if (next.from !== now.from) expect(next.from).toBe(now.to);
  }
});
