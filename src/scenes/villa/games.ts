import { mix } from './routes.ts';
import type { Place } from './routine.ts';

export type Game = 'polo' | 'volley';
export type Ball = {
  x: number;
  y: number;
  /** Where its shadow falls. */
  floor: number;
  /** The keys of who threw it and who catches it. */
  from: string;
  to: string;
  /** How far the throw is, from 0 to 1. */
  share: number;
};

const THROW_SECONDS = 1.7;
/** The ball rests in the hands for the last part of a throw. */
const FLIGHT = 1.35;

/** The order makes the ball cross the pool or the net. `hand` is the height it is held at. */
const GAMES = {
  polo: { order: ['polo2', 'polo4', 'polo3', 'polo1'], hand: 25, arc: 20 },
  volley: { order: ['volley1', 'volley3', 'volley2', 'volley4'], hand: 37, arc: 16 },
} as const;

/** The ball, or null when fewer than two people have arrived to play. */
export function ballAt(places: readonly Place[], game: Game, seconds: number): Ball | null {
  const { order, hand, arc } = GAMES[game];
  const team = order.flatMap((spot) => places.find((place) => place.spot === spot) ?? []);
  const turn = Math.floor(seconds / THROW_SECONDS);
  const from = team[turn % team.length];
  const to = team[(turn + 1) % team.length];
  if (team.length < 2 || !from || !to) return null;
  const share = Math.min((seconds / THROW_SECONDS - turn) * FLIGHT, 1);
  const floor = mix(from.y, to.y, share);
  return {
    x: mix(from.x, to.x, share),
    y: floor - hand - arc * 4 * share * (1 - share),
    ...{ floor, from: from.key, to: to.key, share },
  };
}
