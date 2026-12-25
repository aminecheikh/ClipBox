import { normalizeEmail } from '../../shared/email.ts';
import type { Person } from '../../shared/schemas.ts';

export type PersonRow = Person & {
  id: string;
  email: string;
  salt: string | null;
  keyHash: string | null;
};

const COLUMNS = 'id, email, name, role, salt, key_hash AS keyHash';

export const findPersonByEmail = (db: D1Database, email: string): Promise<PersonRow | null> =>
  db
    .prepare(`SELECT ${COLUMNS} FROM people WHERE email = ?`)
    .bind(normalizeEmail(email))
    .first<PersonRow>();

export const personStatement = (db: D1Database, id: string): D1PreparedStatement =>
  db.prepare(`SELECT ${COLUMNS} FROM people WHERE id = ?`).bind(id);

export const findPersonById = (db: D1Database, id: string): Promise<PersonRow | null> =>
  personStatement(db, id).first<PersonRow>();

export type AccountRow = Pick<PersonRow, 'id' | 'email' | 'role'> & { hasJoined: 0 | 1 };

export const accountsStatement = (db: D1Database): D1PreparedStatement =>
  db.prepare('SELECT id, email, role, key_hash IS NOT NULL AS hasJoined FROM people');

type NewFriend = { id: string; email: string; characterId: string; now: number };

/** Adds nobody if the email is known, or if the character has an account or does not exist. */
export const addFriendStatement = (db: D1Database, friend: NewFriend): D1PreparedStatement =>
  db
    .prepare(
      `INSERT INTO people (id, email, name, role, created_at)
       SELECT ?1, ?2, name, 'friend', ?3 FROM characters WHERE id = ?4 AND person_id IS NULL
       ON CONFLICT (email) DO NOTHING`,
    )
    .bind(friend.id, normalizeEmail(friend.email), friend.now, friend.characterId);

/** Sessions and links go with the account. An owner's account stays. */
export const removeFriendStatement = (db: D1Database, characterId: string): D1PreparedStatement =>
  db
    .prepare(
      `DELETE FROM people
       WHERE id = (SELECT person_id FROM characters WHERE id = ?) AND role = 'friend'`,
    )
    .bind(characterId);

/** An account is always called what its character is called. */
export const matchNamesStatement = (db: D1Database): D1PreparedStatement =>
  db.prepare(
    `UPDATE people SET name = characters.name FROM characters
     WHERE characters.person_id = people.id AND characters.name <> people.name`,
  );
