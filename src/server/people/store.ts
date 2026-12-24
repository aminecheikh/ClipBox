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

/** An account is always called what its character is called. */
export const matchNamesStatement = (db: D1Database): D1PreparedStatement =>
  db.prepare(
    `UPDATE people SET name = characters.name FROM characters
     WHERE characters.person_id = people.id AND characters.name <> people.name`,
  );
