import type { Place } from '../../scenes/villa/routine.ts';
import { CAT_KEY } from '../../scenes/villa/scene.ts';
import type { Character } from '../../shared/schemas.ts';
import type { Greeting } from './guests.ts';
import { CAT_SAYINGS, isShouted, sayingsFor } from './sayings.ts';

/** An answer is for whoever tapped. Everything else is small talk between the characters. */
export type Talk = Greeting & { isAnswer: boolean };

/** What the one bubble shows, and over whom. */
export type Said = {
  key: string;
  /** Small talk has no name on it. */
  name: string | null;
  line: string;
  isShouted: boolean;
  isAngry: boolean;
};

export const nameIn = (guests: readonly Character[], key: string): string =>
  key === CAT_KEY ? 'The cat' : (guests.find(({ id }) => id === key)?.name ?? '');

/** For screen readers. */
export const announce = (name: string, line: string): string => (line ? `${name}: ${line}` : name);

type Now = { talk: Talk | null; pointed: string | null; guests: readonly Character[] };

/** A mouse on somebody shows their name, unless they are just answering. */
export function saidNow({ talk, pointed, guests }: Now): Said | null {
  const isAnswering = talk?.isAnswer && (pointed === null || pointed === talk.key);
  if (pointed !== null && !isAnswering) {
    const name = nameIn(guests, pointed);
    return { key: pointed, name, line: '', isShouted: false, isAngry: false };
  }
  if (!talk || (!talk.line && !isAnswering)) return null;
  const { key, line } = talk;
  const isLoud = isShouted(line);
  const isShouter = guests.find(({ id }) => id === key)?.look.habit === 'shouter';
  return {
    ...{ key, line, name: isAnswering ? nameIn(guests, key) : null },
    ...{ isShouted: isLoud, isAngry: isLoud && isShouter },
  };
}

type Doing = Pick<Place, 'key' | 'activity'>;

function sayingsOf(place: Doing, guests: readonly Character[]): readonly string[] {
  const guest = guests.find(({ id }) => id === place.key);
  return guest ? sayingsFor(place, guest.lines) : CAT_SAYINGS;
}

/** One line after the other, so everybody's own lines come first. */
export function answerOf(place: Doing, guests: readonly Character[], count: number): Talk {
  const sayings = sayingsOf(place, guests);
  return { key: place.key, line: sayings[count % sayings.length] ?? '', isAnswer: true };
}

type PickOne = <Thing>(things: readonly Thing[]) => Thing | undefined;

const pickAny: PickOne = (things) => things[Math.floor(Math.random() * things.length)];

/** Somebody else than before says something, if anybody has something to say. */
export function smallTalk(
  places: readonly Doing[],
  guests: readonly Character[],
  before: Talk | null,
  pick: PickOne = pickAny,
): Talk {
  const talkers = places.filter(
    (place) => place.key !== before?.key && sayingsOf(place, guests).length > 0,
  );
  const place = pick(talkers);
  const line = place && pick(sayingsOf(place, guests));
  return { key: place?.key ?? '', line: line ?? '', isAnswer: false };
}

const FIRST_WORDS_MS = 600;
const SMALL_TALK_MS = 3_200;
const ANSWER_MS = 6_000;

/** How long a bubble stays before the next one. */
export function waitAfter(talk: Talk | null): number {
  if (!talk) return FIRST_WORDS_MS;
  return talk.isAnswer ? ANSWER_MS : SMALL_TALK_MS;
}
