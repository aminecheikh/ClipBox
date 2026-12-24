import { env } from 'cloudflare:test';
import { buildInvite } from '../../scripts/invite-sql.ts';
import { sha256Hex } from '../../src/server/auth/secrets.ts';
import type { Look } from '../../src/shared/look.ts';
import type { Person } from '../../src/shared/schemas.ts';

export const MAYA = 'maya@example.test';

type Invitation = { email?: string; name?: string; role?: Person['role']; now?: number };

/** Runs the statements the terminal command would run, and returns the link's token. */
export async function invite(invitation: Invitation = {}): Promise<string> {
  const { token, statements } = await buildInvite({
    email: MAYA,
    name: 'Maya',
    role: 'friend',
    now: Date.now(),
    ...invitation,
  });
  await env.DB.batch(statements.map((sql) => env.DB.prepare(sql)));
  return token;
}

export async function rows<Row>(sql: string): Promise<Row[]> {
  return (await env.DB.prepare(sql).all<Row>()).results;
}

/** A character nobody is connected to yet. */
export async function addCharacter(id: string, name: string, look?: Look): Promise<void> {
  await env.DB.prepare('INSERT INTO characters (id, name, look, created_at) VALUES (?, ?, ?, 1)')
    .bind(id, name, look ? JSON.stringify(look) : null)
    .run();
}

/** The character a link is for. A made-up one if there is no such link. */
export async function characterOf(token: string): Promise<string> {
  const character = await env.DB.prepare(
    `SELECT id FROM characters
     WHERE person_id = (SELECT person_id FROM links WHERE token_hash = ?)`,
  )
    .bind(await sha256Hex(token))
    .first<{ id: string }>();
  return character?.id ?? crypto.randomUUID();
}

export async function setPassword(personId: string, salt: string, keyHash: string): Promise<void> {
  await env.DB.prepare('UPDATE people SET salt = ?, key_hash = ? WHERE id = ?')
    .bind(salt, keyHash, personId)
    .run();
}
