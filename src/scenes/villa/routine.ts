import type { Look } from '../../shared/look.ts';
import type { Layout } from './layout.ts';
import {
  createRouteFinder,
  mix,
  pointAlong,
  type Activity,
  type Point,
  type RouteFinder,
} from './routes.ts';

export type Place = {
  key: string;
  /** Where their feet are, in scene pixels. */
  x: number;
  y: number;
  /** How far they reach above their feet, for buttons and speech bubbles. */
  height: number;
  activity: Activity;
  /** Under water after a jump. Somebody in the house or a car is not hidden. */
  isHidden: boolean;
  isSwimming: boolean;
  isFlipped: boolean;
  isTipsy: boolean;
  /** On their feet and moving, also around the diving board. */
  isWalking: boolean;
  /** The spot they have arrived at, or null on the way. */
  spot: string | null;
  /** How far the splash of a jump is, from 0 to 1. */
  splash: number | null;
};
type Person = { key: string; habit?: Look['habit'] };
type Stay = Omit<Place, 'key' | 'height' | 'isTipsy'>;
/** What somebody does from one moment on: the plan, the round, and when the round began for them. */
type Moment = { plan: readonly string[]; round: number; begin: number; seconds: number };

export const ROUND_SECONDS = 40;
/** The villa opens in the middle of a round, when everybody has arrived. */
const HEAD_START = 24;
const STILL_HEAD_START = 38.2;
/** People leave one after another. */
const LEAVE_GAP = 0.7;
const LEAVE_GROUPS = 12;

const STANDING = 30;
const SWIMMING = 23;
const HEIGHTS: Partial<Record<Activity, number>> = {
  ...{ roof: 38, table: 23, drink: 23, sit: 27, pet: 27, car: 20, house: 26 },
};
const SWIMS: readonly Activity[] = ['polo', 'float', 'tub', 'duck'];
/** Where the driver sits, a little beside the spot they walk to. */
const DRIVER_SEATS: Readonly<Record<string, Point>> = {
  car1: { x: 117, y: 203 },
  car2: { x: 185, y: 208 },
};

/** The rubber duck drifts, with or without somebody on it. */
export const duckX = (seconds: number): number => 520 + Math.sin(seconds * 0.35) * 28;

/** One jump into the pool, from the board and back to it. */
const JUMP = { start: 3, takeOff: 4, dive: 5.25, surface: 6.15, climbOut: 9, onDeck: 9.4, end: 13 };
const JUMP_HEIGHT = 28;

function jumping(since: number): Partial<Stay> {
  const time = Math.max(0, since) % JUMP.end;
  const share = (from: number, to: number) => (time - from) / (to - from);
  if (time < JUMP.start) return {};
  if (time < JUMP.takeOff) {
    const x = mix(684, 663, share(JUMP.start, JUMP.takeOff));
    return { x, y: 204, isWalking: true, isFlipped: true };
  }
  if (time < JUMP.dive) {
    const part = share(JUMP.takeOff, JUMP.dive);
    const arc = JUMP_HEIGHT * 4 * part * (1 - part);
    return { x: mix(663, 628, part), y: mix(204, 202, part) - arc };
  }
  if (time < JUMP.surface) {
    return { x: 628, y: 202, isHidden: true, splash: share(JUMP.dive, JUMP.surface) };
  }
  if (time < JUMP.climbOut) {
    return { x: mix(628, 652, share(JUMP.surface, JUMP.climbOut)), y: 205, isSwimming: true };
  }
  if (time < JUMP.onDeck) {
    return { x: mix(652, 662, share(JUMP.climbOut, JUMP.onDeck)), y: 206, isWalking: true };
  }
  return { x: mix(662, 684, share(JUMP.onDeck, JUMP.end)), y: 206, isWalking: true };
}

function stayAt(
  layout: Layout,
  id: string,
  { seconds, since, isStill }: { seconds: number; since: number; isStill: boolean },
): Stay {
  const spot = layout.spots[id];
  if (!spot) throw new Error(`There is no spot called ${id}`);
  const { x, y, activity } = spot;
  const stay: Stay = {
    ...{ x, y, activity, spot: id, splash: null, isFlipped: spot.facesLeft ?? false },
    ...{ isHidden: false, isWalking: false, isSwimming: SWIMS.includes(activity) },
  };
  if (activity === 'duck') return { ...stay, x: duckX(seconds) };
  if (activity === 'car') return { ...stay, ...DRIVER_SEATS[id] };
  if (isStill) return stay;
  if (activity === 'bomb') return { ...stay, ...jumping(seconds - since) };
  const sways = activity === 'dance' || activity === 'roof';
  return sways ? { ...stay, x: x + Math.sin(seconds * 4) * 3 } : stay;
}

const heightOf = ({ activity, isSwimming, isWalking }: Stay): number => {
  if (isSwimming) return SWIMMING;
  return isWalking ? STANDING : (HEIGHTS[activity] ?? STANDING);
};

function isInWater({ water }: Layout, { x, y }: Point): boolean {
  return water.some(
    ({ left, right, top, bottom }) => x > left && x < right && y > top && y < bottom,
  );
}

/** The first climber gets the roof. Everybody else takes the next routine in the list. */
function planFor(layout: Layout, people: readonly Person[], index: number): readonly string[] {
  const climber = people.findIndex((person) => person.habit === 'climber');
  if (index === climber) return layout.climberRoutine;
  const turn = climber !== -1 && index > climber ? index - 1 : index;
  return layout.routines[turn % layout.routines.length] ?? [];
}

function createWalker(layout: Layout, findRoute: RouteFinder, isStill: boolean) {
  const activityOf = (id: string) => layout.spots[id]?.activity;
  const travelTime = (from: string, to: string) => findRoute(from, to).length / layout.speed;

  return ({ plan, round, begin, seconds }: Moment): Omit<Place, 'key'> => {
    const spotIn = (ahead: number) => plan[(round + ahead + plan.length) % plan.length] ?? '';
    const [origin, from, to, following] = [spotIn(-2), spotIn(-1), spotIn(0), spotIn(1)];
    const arrival = begin + travelTime(from, to);
    const goesToRoof = activityOf(to) === 'roof';
    if (seconds >= arrival) {
      const stay = stayAt(layout, to, { seconds, since: arrival, isStill });
      const isDrinking = stay.activity === 'table' && activityOf(following) === 'roof';
      const activity = isDrinking ? 'drink' : stay.activity;
      return { ...stay, activity, height: heightOf(stay), isTipsy: goesToRoof };
    }
    const since = begin - ROUND_SECONDS + travelTime(origin, from);
    const first = stayAt(layout, from, { seconds: begin, since, isStill });
    const last = stayAt(layout, to, { seconds: arrival, since: arrival, isStill });
    const way = [first, ...findRoute(from, to).points.slice(1, -1), last];
    const { x, y, goesLeft } = pointAlong(way, (seconds - begin) / (arrival - begin));
    const isTipsy = goesToRoof || activityOf(from) === 'roof';
    const step: Stay = {
      ...{ x: x + (isTipsy ? Math.sin(seconds * 5) * 2 : 0), y, activity: 'walk', spot: null },
      ...{ isHidden: false, isWalking: true, isFlipped: goesLeft, splash: null },
      isSwimming: isInWater(layout, { x, y }),
    };
    return { ...step, height: heightOf(step), isTipsy };
  };
}

/**
 * Where everybody is at a given second. Every 40 seconds each person goes on to the next spot of
 * their routine. With `isStill` they are simply there, and nothing changes within a round.
 */
export function createRoutine(
  layout: Layout,
  people: readonly Person[],
  isStill: boolean,
): (seconds: number) => Place[] {
  const walk = createWalker(layout, createRouteFinder(layout), isStill);
  const plans = people.map(({ key }, index) => ({
    key,
    plan: planFor(layout, people, index),
    delay: isStill ? 0 : ((index * 5) % LEAVE_GROUPS) * LEAVE_GAP,
  }));
  return (time) => {
    const seconds = isStill ? stillMoment(time) : time;
    return plans.map(({ key, plan, delay }) => {
      const clock = seconds + (isStill ? 0 : HEAD_START) - delay;
      const begin = seconds - (clock % ROUND_SECONDS);
      return { key, ...walk({ plan, round: Math.floor(clock / ROUND_SECONDS), begin, seconds }) };
    });
  };
}

/** The one moment of a round that is shown when nothing may move. */
export const stillMoment = (seconds: number): number =>
  Math.floor(seconds / ROUND_SECONDS) * ROUND_SECONDS + STILL_HEAD_START;
