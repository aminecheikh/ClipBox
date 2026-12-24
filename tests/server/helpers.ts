import { env } from 'cloudflare:test';
import { buildInvite } from '../../scripts/invite-sql.ts';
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
