import { starterLook, type Look } from '../../shared/look.ts';
import type { Profile } from '../../shared/profile.ts';
import type { Character, Me, Villa } from '../../shared/schemas.ts';
import { matchNamesStatement, personStatement, type PersonRow } from '../people/store.ts';
import { toWords, wordsStatement, type WordsRow } from './words.store.ts';

export type CharacterRow = {
  id: string;
  name: string;
  look: string | null;
  lines: string;
  personId: string | null;
};

type Whose = { characterId: string } | { personId: string };

const SELECT = 'SELECT id, name, look, lines, person_id AS personId FROM characters';

const isWhose = (whose: Whose) =>
  'personId' in whose
    ? ({ condition: 'person_id = ?1', id: whose.personId } as const)
    : ({ condition: 'id = ?1', id: whose.characterId } as const);

/** What is stored was checked when it was saved, so reading it needs no second check. */
export const toCharacter = ({ id, name, look, lines }: CharacterRow): Character => ({
  id,
  name,
  look: look === null ? starterLook(id) : (JSON.parse(look) as Look),
  lines: JSON.parse(lines) as string[],
});

/** Everybody, in the order they were made. */
export const charactersStatement = (db: D1Database): D1PreparedStatement =>
  db.prepare(`${SELECT} ORDER BY created_at, rowid`);

export function characterStatement(db: D1Database, whose: Whose): D1PreparedStatement {
  const { condition, id } = isWhose(whose);
  return db.prepare(`${SELECT} WHERE ${condition}`).bind(id);
}

/** Changes the character and the name of its account together. */
export function saveProfileStatements(
  db: D1Database,
  whose: Whose,
  { name, lines }: Profile,
): D1PreparedStatement[] {
  const { condition, id } = isWhose(whose);
  return [
    db
      .prepare(`UPDATE characters SET name = ?2, lines = ?3 WHERE ${condition}`)
      .bind(id, name, JSON.stringify(lines)),
    matchNamesStatement(db),
  ];
}

/** Everything the villa shows, in one call to the database. Null if the account is gone. */
export async function readVilla(db: D1Database, personId: string): Promise<Villa | null> {
  const [people, characters, words] = await db.batch([
    personStatement(db, personId),
    charactersStatement(db),
    wordsStatement(db),
  ]);
  const person = people?.results[0] as PersonRow | undefined;
  const everybody = (characters?.results ?? []) as CharacterRow[];
  const mine = everybody.find((character) => character.personId === personId);
  if (!person || !mine) return null;
  return {
    me: { characterId: mine.id, role: person.role },
    characters: everybody.map(toCharacter),
    words: toWords((words?.results ?? []) as WordsRow[]),
  };
}

const meStatements = (db: D1Database, personId: string) => [
  characterStatement(db, { personId }),
  personStatement(db, personId),
];

function toMe([characters, people]: D1Result[]): Me | null {
  const mine = characters?.results[0] as CharacterRow | undefined;
  const person = people?.results[0] as PersonRow | undefined;
  return mine && person ? { ...toCharacter(mine), email: person.email, role: person.role } : null;
}

export const readMe = async (db: D1Database, personId: string): Promise<Me | null> =>
  toMe(await db.batch(meStatements(db, personId)));

/** Null if the account is gone. Then nothing was saved. */
export async function saveMe(
  db: D1Database,
  personId: string,
  profile: Profile,
): Promise<Me | null> {
  const save = saveProfileStatements(db, { personId }, profile);
  const results = await db.batch([...save, ...meStatements(db, personId)]);
  return toMe(results.slice(save.length));
}
