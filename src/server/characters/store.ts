import { starterLook, type Look } from '../../shared/look.ts';
import { MAX_CHARACTERS } from '../../shared/limits.ts';
import type { Profile } from '../../shared/profile.ts';
import type { Character, CrewMember, Invited, Me, Villa } from '../../shared/schemas.ts';
import { matchNamesStatement, personStatement, type PersonRow } from '../people/store.ts';
import { shuffled } from './shuffled.ts';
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

type LookRow = Pick<CharacterRow, 'id' | 'look'>;

/** What is stored was checked when it was saved, so reading it needs no second check. */
const toLook = ({ id, look }: LookRow): Look =>
  look === null ? starterLook(id) : (JSON.parse(look) as Look);

export const toCharacter = ({ id, name, look, lines }: CharacterRow): Character => ({
  id,
  name,
  look: toLook({ id, look }),
  lines: JSON.parse(lines) as string[],
});

/** Everybody, in the order they were made. */
export const charactersStatement = (db: D1Database): D1PreparedStatement =>
  db.prepare(`${SELECT} ORDER BY created_at, rowid`);

export function characterStatement(db: D1Database, whose: Whose): D1PreparedStatement {
  const { condition, id } = isWhose(whose);
  return db.prepare(`${SELECT} WHERE ${condition}`).bind(id);
}

/**
 * Changes the character and the name of its account together. With a person, it only changes the
 * character if it is still theirs.
 */
export function saveProfileStatements(
  db: D1Database,
  characterId: string,
  { name, lines }: Profile,
  personId?: string,
): D1PreparedStatement[] {
  const values = [characterId, name, JSON.stringify(lines)];
  const save = 'UPDATE characters SET name = ?2, lines = ?3 WHERE id = ?1';
  return [
    personId === undefined
      ? db.prepare(save).bind(...values)
      : db.prepare(`${save} AND person_id = ?4`).bind(...values, personId),
    matchNamesStatement(db),
  ];
}

/** Null if there is no such character. */
export async function saveCharacter(
  db: D1Database,
  characterId: string,
  profile: Profile,
): Promise<Character | null> {
  const results = await db.batch<CharacterRow>([
    ...saveProfileStatements(db, characterId, profile),
    characterStatement(db, { characterId }),
  ]);
  const row = results.at(-1)?.results[0];
  return row ? toCharacter(row) : null;
}

/** The new character's id, or null if the villa is full. */
export async function addCharacter(
  db: D1Database,
  name: string,
  now: number,
): Promise<string | null> {
  const added = await db
    .prepare(
      `INSERT INTO characters (id, name, created_at)
       SELECT ?1, ?2, ?3 WHERE (SELECT count(*) FROM characters) < ?4 RETURNING id`,
    )
    .bind(crypto.randomUUID(), name, now, MAX_CHARACTERS)
    .first<{ id: string }>();
  return added?.id ?? null;
}

/** Null once the character is gone. Nobody with an account loses their character this way. */
export async function removeCharacter(
  db: D1Database,
  characterId: string,
): Promise<'not-found' | 'has-account' | null> {
  const [removed, left] = await db.batch([
    db
      .prepare('DELETE FROM characters WHERE id = ? AND person_id IS NULL RETURNING id')
      .bind(characterId),
    characterStatement(db, { characterId }),
  ]);
  if (removed?.results.length) return null;
  return left?.results.length ? 'has-account' : 'not-found';
}

/** Returns the character's id, or nothing if it is taken or either of the two does not exist. */
export const connectStatement = (
  db: D1Database,
  characterId: string,
  personId: string,
): D1PreparedStatement =>
  db
    .prepare(
      `UPDATE characters SET person_id = ?2
       WHERE id = ?1 AND person_id IS NULL AND EXISTS (SELECT 1 FROM people WHERE id = ?2)
       RETURNING id`,
    )
    .bind(characterId, personId);

/**
 * Moves an account to a character that is still free. The character left behind waits for somebody
 * new if it has a look of its own. Otherwise it was only a stand-in and goes.
 */
export function moveAccountStatements(
  db: D1Database,
  characterId: string,
  personId: string,
): D1PreparedStatement[] {
  const isFree = 'EXISTS (SELECT 1 FROM characters WHERE id = ?1 AND person_id IS NULL)';
  return [
    db
      .prepare(`DELETE FROM characters WHERE person_id = ?2 AND look IS NULL AND ${isFree}`)
      .bind(characterId, personId),
    db
      .prepare(`UPDATE characters SET person_id = NULL WHERE person_id = ?2 AND ${isFree}`)
      .bind(characterId, personId),
    connectStatement(db, characterId, personId),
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

/** A habit shows in the villa, so only people who are signed in may know it. */
const withoutHabit = (look: Look): Look => ({ ...look, habit: undefined });

/** Everybody's look for somebody with a link. Reads nothing else, so nothing else can slip out. */
export async function readCrew(db: D1Database): Promise<CrewMember[]> {
  const { results } = await db.prepare('SELECT id, look FROM characters').all<LookRow>();
  return shuffled(results.map((row) => ({ id: row.id, look: withoutHabit(toLook(row)) })));
}

/** Everybody's look for visitors, without the ids. */
export const readLooks = async (db: D1Database): Promise<Look[]> =>
  (await readCrew(db)).map(({ look }) => look);

/** Who a link is for. A starter look is one nobody can recognise themselves by. */
export async function readInvited(
  db: D1Database,
  personId: string,
): Promise<{ invited: Invited; role: Me['role']; hasOwnLook: boolean } | null> {
  const results = await db.batch(meStatements(db, personId));
  const me = toMe(results);
  if (!me) return null;
  const { id, name, email, look, role } = me;
  const row = results[0]?.results[0] as CharacterRow;
  return { invited: { characterId: id, name, email, look }, role, hasOwnLook: row.look !== null };
}

/** Null if the account is gone. Nothing is saved then, or if they have another character now. */
export async function saveMe(
  db: D1Database,
  personId: string,
  characterId: string,
  profile: Profile,
): Promise<Me | 'other-character' | null> {
  const save = saveProfileStatements(db, characterId, profile, personId);
  const results = await db.batch([...save, ...meStatements(db, personId)]);
  const me = toMe(results.slice(save.length));
  return me && me.id !== characterId ? 'other-character' : me;
}
