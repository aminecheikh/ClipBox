import { describe, expect, test } from 'vitest';
import type { Look } from '../../shared/look.ts';
import { VILLA } from './layout.ts';
import { createRoutine, ROUND_SECONDS, type Place } from './routine.ts';
import { createRouteFinder } from './routes.ts';

type Person = { key: string; habit?: Look['habit'] };
const WHOLE_DAY = 8 * ROUND_SECONDS;

const people: Person[] = Array.from({ length: 20 }, (_, i) => ({
  key: `${i}`,
  ...(i === 3 ? { habit: 'climber' as const } : {}),
}));
const doing = (places: Place[], activity: Place['activity']) =>
  places.filter((place) => place.activity === activity).map((place) => place.key);

function seen(who: Person[], activity: Place['activity']): string[] {
  const at = createRoutine(VILLA, who, false);
  const keys = Array.from({ length: 2 * WHOLE_DAY }, (_, t) => doing(at(t), activity));
  return [...new Set(keys.flat())];
}

describe('VILLA', () => {
  test('test_routines_when_any_round_is_checked_never_share_a_spot', () => {
    expect(VILLA.routines).toHaveLength(20);
    for (let round = 0; round < 8; round += 1) {
      const spots = [...VILLA.routines, VILLA.climberRoutine].map((routine) => routine[round]);
      expect(new Set(spots).size).toBe(21);
      expect(spots.every((spot) => spot! in VILLA.spots)).toBe(true);
    }
  });

  test('test_routines_when_any_round_is_checked_first_twelve_have_a_game', () => {
    for (let round = 0; round < 8; round += 1) {
      const activities = VILLA.routines
        .slice(0, 12)
        .map((routine) => VILLA.spots[routine[round]!]!.activity);
      const players = (game: string) => activities.filter((activity) => activity === game).length;
      expect(Math.max(players('polo'), players('volley'))).toBeGreaterThanOrEqual(2);
    }
  });

  test('test_routines_when_any_round_is_checked_nobody_stands_on_top_of_another', () => {
    const routines = [...VILLA.routines, VILLA.climberRoutine];
    for (let round = 0; round < 8; round += 1) {
      const spots = routines.map((routine) => routine[round]!);
      const tooClose = spots.flatMap((one, i) =>
        spots.slice(i + 1).flatMap((other) => {
          const [a, b] = [VILLA.spots[one]!, VILLA.spots[other]!];
          return Math.hypot(a.x - b.x, a.y - b.y) < 16 ? [`${round}: ${one} ${other}`] : [];
        }),
      );
      expect(tooClose).toEqual([]);
    }
  });

  test('test_routines_when_compared_give_everybody_many_things_to_do', () => {
    for (const routine of [...VILLA.routines, VILLA.climberRoutine]) {
      expect(routine).toHaveLength(8);
      expect(
        new Set(routine.map((spot) => VILLA.spots[spot]!.activity)).size,
      ).toBeGreaterThanOrEqual(5);
    }
  });

  test('test_routes_when_any_two_spots_are_picked_connect_them_within_a_round', () => {
    const findRoute = createRouteFinder(VILLA);
    const spots = Object.keys(VILLA.spots);
    for (const from of spots) {
      for (const to of spots) {
        const { points, length } = findRoute(from, to);
        const [start, end] = [VILLA.spots[from]!, VILLA.spots[to]!];
        expect(points[0]).toMatchObject({ x: start.x, y: start.y });
        expect(points.at(-1)).toMatchObject({ x: end.x, y: end.y });
        expect(length / VILLA.speed).toBeLessThan(ROUND_SECONDS - 8);
      }
    }
  });

  test('test_routes_when_there_is_no_way_says_so', () => {
    const island = { x: 0, y: 0, links: [], activity: 'talk' as const };
    const findRoute = createRouteFinder({ paths: {}, spots: { here: island, there: island } });
    expect(() => findRoute('here', 'there')).toThrow('here');
  });
});

describe('createRoutine', () => {
  test('test_routine_when_time_passes_nobody_jumps', () => {
    const at = createRoutine(VILLA, people, false);
    let before = at(0);
    for (let step = 1; step <= 6400; step += 1) {
      const after = at(step / 10);
      before.forEach((place, i) => {
        if (place.isHidden || after[i]!.isHidden) return;
        const distance = Math.hypot(after[i]!.x - place.x, after[i]!.y - place.y);
        if (distance >= 9) expect.fail(`${place.key} jumps ${distance} at ${step / 10}`);
      });
      before = after;
    }
  });

  test('test_routine_when_nobody_climbs_all_twenty_have_their_own_routine', () => {
    const at = createRoutine(
      VILLA,
      people.map(({ key }) => ({ key })),
      true,
    );
    for (let t = 0; t < WHOLE_DAY; t += ROUND_SECONDS) {
      expect(new Set(at(t).map((place) => place.spot)).size).toBe(20);
    }
  });

  test('test_routine_when_there_is_a_climber_only_they_are_on_the_roof', () => {
    expect(seen(people, 'roof')).toEqual(['3']);
    expect(seen(people, 'drink')).toEqual(['3']);
  });

  test('test_routine_when_nobody_climbs_the_roof_stays_empty', () => {
    expect(seen([{ key: 'a' }, { key: 'b', habit: 'shouter' }], 'roof')).toEqual([]);
  });

  test('test_routine_when_there_are_two_climbers_the_first_one_climbs', () => {
    const both: Person[] = ['a', 'b', 'c'].map((key) => ({
      key,
      ...(key === 'a' ? {} : { habit: 'climber' }),
    }));
    expect(seen(both, 'roof')).toEqual(['b']);
  });

  test('test_routine_when_the_climber_climbs_they_had_a_drink_and_wobble', () => {
    const at = createRoutine(VILLA, [{ key: 'a', habit: 'climber' }], false);
    const day = Array.from({ length: WHOLE_DAY }, (_, t) => at(t)[0]!);
    const roof = day.findIndex((place) => place.activity === 'roof');
    const before = day.slice(0, roof).filter((place) => place.activity !== 'walk');
    expect(before.at(-1)!.activity).toBe('drink');
    expect(day[roof - 1]).toMatchObject({ activity: 'walk', isTipsy: true });
    expect(day[roof]).toMatchObject({ isTipsy: true, isHidden: false });
    expect(day.filter((place) => place.activity === 'drink').some((place) => place.isTipsy)).toBe(
      false,
    );
  });

  test('test_routine_when_motion_is_reduced_nobody_walks', () => {
    const at = createRoutine(VILLA, people, true);
    for (let t = 0; t < 320; t += 5) {
      expect(at(t).some((place) => place.activity === 'walk')).toBe(false);
      expect(at(t)).toEqual(at(Math.floor(t / ROUND_SECONDS) * ROUND_SECONDS));
      expect(at(t).some((place) => place.isHidden || place.splash !== null)).toBe(false);
    }
    expect(at(0)).not.toEqual(at(ROUND_SECONDS));
  });

  test('test_routine_when_someone_jumps_in_they_are_hidden_while_it_splashes', () => {
    const at = createRoutine(VILLA, people, false);
    const all = Array.from({ length: WHOLE_DAY * 5 }, (_, t) => at(t / 5)).flat();
    const splashes = all.filter((place) => place.splash !== null);
    expect(splashes.length).toBeGreaterThan(0);
    expect(splashes.every((place) => place.isHidden && place.activity === 'bomb')).toBe(true);
    expect(splashes.every(({ splash }) => splash! >= 0 && splash! <= 1)).toBe(true);
  });

  test('test_routine_when_someone_crosses_the_pool_they_swim', () => {
    const at = createRoutine(VILLA, people, false);
    const walkers = Array.from({ length: WHOLE_DAY }, (_, t) => at(t))
      .flat()
      .filter((place) => place.activity === 'walk');
    const inPool = walkers.filter(({ x, y }) => x > 460 && x < 650 && y > 145 && y < 205);
    const onLawn = walkers.filter(({ x }) => x < 310);
    expect(inPool.length).toBeGreaterThan(0);
    expect(inPool.every((place) => place.isSwimming)).toBe(true);
    expect(onLawn.every((place) => !place.isSwimming)).toBe(true);
  });

  test('test_routine_when_the_villa_is_nearly_empty_still_works', () => {
    expect(createRoutine(VILLA, [], false)(12)).toEqual([]);
    const at = createRoutine(VILLA, [{ key: 'only' }], false);
    for (let t = 0; t < WHOLE_DAY; t += 1) {
      expect(at(t)).toHaveLength(1);
      expect(at(t)[0]).toMatchObject({ key: 'only' });
      expect(Number.isFinite(at(t)[0]!.x + at(t)[0]!.y)).toBe(true);
    }
  });
});
