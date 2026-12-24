import { emailHash, randomToken, sha256Hex } from '../src/server/auth/secrets.ts';
import { normalizeEmail } from '../src/shared/email.ts';
import type { Person } from '../src/shared/schemas.ts';

const LINK_LIFETIME_MS = 24 * 60 * 60 * 1000;

type Invitation = { email: string; name: string; role: Person['role']; now: number };

/** The terminal command takes no bound values. As hex, nothing typed can become SQL. */
function sqlText(value: string): string {
  const hex = Array.from(new TextEncoder().encode(value), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  return `CAST(X'${hex}' AS TEXT)`;
}

/**
 * Creates the person and their character if needed. A new link replaces older ones and ends any wait.
 */
export async function buildInvite({
  email,
  name,
  role,
  now,
}: Invitation): Promise<{ token: string; statements: string[] }> {
  const token = randomToken();
  const address = sqlText(normalizeEmail(email));
  const person = `(SELECT id FROM people WHERE email = ${address})`;
  const newPerson = [crypto.randomUUID(), normalizeEmail(email), name, role]
    .map(sqlText)
    .join(', ');
  return {
    token,
    statements: [
      `INSERT INTO people (id, email, name, role, created_at) VALUES (${newPerson}, ${now})
       ON CONFLICT (email) DO UPDATE SET role = 'owner' WHERE excluded.role = 'owner'`,
      `INSERT INTO characters (id, name, person_id, created_at)
       SELECT ${sqlText(crypto.randomUUID())}, name, id, ${now} FROM people
       WHERE email = ${address}
       AND NOT EXISTS (SELECT 1 FROM characters WHERE person_id = people.id)`,
      `DELETE FROM links WHERE person_id = ${person}`,
      `INSERT INTO links (token_hash, person_id, expires_at)
       VALUES (${sqlText(await sha256Hex(token))}, ${person}, ${now + LINK_LIFETIME_MS})`,
      `DELETE FROM sign_in_attempts WHERE email_hash = ${sqlText(await emailHash(email))}`,
    ],
  };
}
