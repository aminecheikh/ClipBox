import type { Look } from '../../shared/look.ts';
import { MAX_CHARACTERS } from '../../shared/limits.ts';
import type { Character } from '../../shared/schemas.ts';

export type Greeting = { key: string; line: string };

/** Visitors never learn somebody's habit, so it does not count. */
const visible = (look: Look) => JSON.stringify({ ...look, habit: undefined });
const isSameLook = (a: Look, b: Look) => visible(a) === visible(b);

/** The villa has a spot for 20. Should there ever be more, these ones always get in. */
export function pickGuests(characters: readonly Character[], alwaysIn: string[]): Character[] {
  const places = new Set(alwaysIn);
  const isExpected = ({ id }: Character) => places.has(id);
  const free = MAX_CHARACTERS - characters.filter(isExpected).length;
  const others = new Set(characters.filter((one) => !isExpected(one)).slice(0, free));
  return characters.filter((one) => isExpected(one) || others.has(one));
}

/** What the villa says to somebody who tapped a character on the sign-in page. */
export function greetingFor(
  tapped: Look | null,
  characters: readonly Character[],
  myId: string,
): Greeting | null {
  if (!tapped) return null;
  const matches = characters.filter(({ look }) => isSameLook(look, tapped));
  if (matches.some(({ id }) => id === myId)) return { key: myId, line: 'I made it!' };
  const [other] = matches;
  return other ? { key: other.id, line: "Nice try, but you're not that one." } : null;
}
