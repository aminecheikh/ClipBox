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

export const findPersonById = (db: D1Database, id: string): Promise<PersonRow | null> =>
  db.prepare(`SELECT ${COLUMNS} FROM people WHERE id = ?`).bind(id).first<PersonRow>();

export const savePasswordStatement = (
  db: D1Database,
  personId: string,
  salt: string,
  keyHash: string,
): D1PreparedStatement =>
  db.prepare('UPDATE people SET salt = ?, key_hash = ? WHERE id = ?').bind(salt, keyHash, personId);
