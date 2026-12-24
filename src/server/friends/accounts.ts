import type { Friend, GivenAccount, KnownFriend } from '../../shared/schemas.ts';
import { makeLinkStatements, openLinksStatement } from '../auth/links.store.ts';
import {
  characterStatement,
  charactersStatement,
  connectStatement,
  moveAccountStatements,
  toCharacter,
  type CharacterRow,
} from '../characters/store.ts';
import {
  accountsStatement,
  addFriendStatement,
  findPersonByEmail,
  findPersonById,
  removeFriendStatement,
  type AccountRow,
} from '../people/store.ts';

export type Refusal = 'not-found' | 'has-account' | 'forbidden';

const findRow = (db: D1Database, characterId: string) =>
  characterStatement(db, { characterId }).first<CharacterRow>();

export async function listFriends(db: D1Database, now: number): Promise<Friend[]> {
  const [characters, people, links] = await db.batch([
    charactersStatement(db),
    accountsStatement(db),
    openLinksStatement(db, now),
  ]);
  const accounts = new Map(((people?.results ?? []) as AccountRow[]).map((row) => [row.id, row]));
  const invited = new Set(
    ((links?.results ?? []) as { personId: string }[]).map(({ personId }) => personId),
  );
  const accountOf = ({ personId }: CharacterRow): Friend['account'] => {
    const account = personId === null ? undefined : accounts.get(personId);
    if (!account) return null;
    const { id, email, role, hasJoined } = account;
    const state = hasJoined ? 'joined' : invited.has(id) ? 'link-open' : 'no-link';
    return { email, role, state };
  };
  return ((characters?.results ?? []) as CharacterRow[]).map((row) => ({
    ...toCharacter(row),
    account: accountOf(row),
  }));
}

/** Makes an account, connects it and makes its link. Null if the email or character is taken. */
async function createAccount(db: D1Database, characterId: string, email: string, now: number) {
  const person = { id: crypto.randomUUID(), email };
  const { token, statements } = await makeLinkStatements(db, person, now);
  const [, connected] = await db.batch([
    addFriendStatement(db, { ...person, characterId, now }),
    connectStatement(db, characterId, person.id),
    ...statements,
  ]);
  return connected?.results.length ? token : null;
}

/** False if the character is taken. */
async function moveAccount(
  db: D1Database,
  characterId: string,
  personId: string,
): Promise<boolean> {
  const results = await db.batch(moveAccountStatements(db, characterId, personId));
  return results.some(({ results: connected }) => connected.length > 0);
}

const toKnown = (row: CharacterRow): KnownFriend => {
  const { id, name, lines } = toCharacter(row);
  return { id, name, lines, hasOwnLook: row.look !== null };
};

/**
 * Somebody new gets a link. An account that exists only moves if the owner named the character it
 * gives up, because that one may be deleted. The statements check again that the new one is free.
 */
export async function giveAccount(
  db: D1Database,
  characterId: string,
  { email, from }: { email: string; from?: string | undefined },
  now: number,
): Promise<GivenAccount | Refusal> {
  const token = await createAccount(db, characterId, email, now);
  if (token) return { token };
  const wanted = await findRow(db, characterId);
  if (!wanted) return 'not-found';
  const person = wanted.personId === null ? await findPersonByEmail(db, email) : null;
  if (!person) return 'has-account';
  const current = await characterStatement(db, { personId: person.id }).first<CharacterRow>();
  if (current && current.id !== from) return { known: toKnown(current) };
  return (await moveAccount(db, characterId, person.id)) ? { token: null } : 'has-account';
}

export async function renewLink(
  db: D1Database,
  characterId: string,
  now: number,
): Promise<{ token: string } | Refusal> {
  const row = await findRow(db, characterId);
  const person = row?.personId ? await findPersonById(db, row.personId) : null;
  if (!person) return 'not-found';
  const { token, statements } = await makeLinkStatements(db, person, now);
  const [made] = await db.batch(statements);
  return made?.results.length ? { token } : 'forbidden';
}

/** Null if the character has no account now. Only an owner's account survives the removal. */
export async function removeAccount(db: D1Database, characterId: string): Promise<Refusal | null> {
  const [, left] = await db.batch<CharacterRow>([
    removeFriendStatement(db, characterId),
    characterStatement(db, { characterId }),
  ]);
  const row = left?.results[0];
  if (!row) return 'not-found';
  return row.personId === null ? null : 'forbidden';
}
