import { randomToken, sha256Hex } from './secrets.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_IDLE_MS = 90 * DAY_MS;
const MAX_AGE_MS = 365 * DAY_MS;

type SessionRow = { personId: string; lastVisitAt: number };

/**
 * Starts a session only if the password that was just checked is still the current one. Otherwise a
 * sign-in with the old password could outlive a reset that happens at the same moment.
 */
export async function startSession(
  db: D1Database,
  person: { id: string; keyHash: string },
  now: number,
): Promise<string | null> {
  const token = randomToken();
  const [, started] = await db.batch([
    db
      .prepare(
        'DELETE FROM sessions WHERE person_id = ? AND (last_visit_at <= ? OR created_at <= ?)',
      )
      .bind(person.id, now - MAX_IDLE_MS, now - MAX_AGE_MS),
    db
      .prepare(
        `INSERT INTO sessions (token_hash, person_id, created_at, last_visit_at)
         SELECT ?1, id, ?2, ?2 FROM people WHERE id = ?3 AND key_hash = ?4
         RETURNING person_id`,
      )
      .bind(await sha256Hex(token), now, person.id, person.keyHash),
  ]);
  return started?.results.length ? token : null;
}

/** Notes the visit at most once a day, to stay far below the free plan's writes. */
export async function readSession(
  db: D1Database,
  token: string,
  now: number,
): Promise<{ personId: string } | null> {
  const tokenHash = await sha256Hex(token);
  const session = await db
    .prepare(
      `SELECT person_id AS personId, last_visit_at AS lastVisitAt FROM sessions
       WHERE token_hash = ? AND last_visit_at > ? AND created_at > ?`,
    )
    .bind(tokenHash, now - MAX_IDLE_MS, now - MAX_AGE_MS)
    .first<SessionRow>();
  if (!session) return null;
  if (now - session.lastVisitAt > DAY_MS) {
    await db
      .prepare('UPDATE sessions SET last_visit_at = ? WHERE token_hash = ?')
      .bind(now, tokenHash)
      .run();
  }
  return { personId: session.personId };
}

export async function endSession(db: D1Database, token: string): Promise<void> {
  await db
    .prepare('DELETE FROM sessions WHERE token_hash = ?')
    .bind(await sha256Hex(token))
    .run();
}

export const endSessionsStatement = (db: D1Database, personId: string): D1PreparedStatement =>
  db.prepare('DELETE FROM sessions WHERE person_id = ?').bind(personId);
