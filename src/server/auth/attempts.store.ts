import { emailHash } from './secrets.ts';

const FORGET_AFTER_MS = 24 * 60 * 60 * 1000;
const FREE_TRIES = 5;
const FIRST_WAIT_MS = 60_000;
const LONGEST_WAIT_MS = 60 * 60 * 1000;
/** Doubling stops here. One minute doubled six times is already past the longest wait. */
const MAX_DOUBLINGS = 6;

export type Attempt = { allowed: true } | { allowed: false; waitSeconds: number };

/** No row comes back while the wait is running, because nothing is updated. */
const COUNT_ATTEMPT = `
  INSERT INTO sign_in_attempts (email_hash, count, last_at, blocked_until) VALUES (?1, 1, ?2, 0)
  ON CONFLICT (email_hash) DO UPDATE SET
    count = count + 1,
    last_at = ?2,
    blocked_until = CASE WHEN count + 1 < ${FREE_TRIES} THEN 0
      ELSE ?2 + min(${LONGEST_WAIT_MS},
        ${FIRST_WAIT_MS} * (1 << min(count + 1 - ${FREE_TRIES}, ${MAX_DOUBLINGS}))) END
  WHERE blocked_until <= ?2
  RETURNING count`;

/** Counts the try before the password is checked, so guesses sent at once cannot slip through. */
export async function reserveAttempt(db: D1Database, email: string, now: number): Promise<Attempt> {
  const hash = await emailHash(email);
  const [, counted, current] = await db.batch<{ blockedUntil?: number }>([
    db.prepare('DELETE FROM sign_in_attempts WHERE last_at < ?').bind(now - FORGET_AFTER_MS),
    db.prepare(COUNT_ATTEMPT).bind(hash, now),
    db
      .prepare('SELECT blocked_until AS blockedUntil FROM sign_in_attempts WHERE email_hash = ?')
      .bind(hash),
  ]);
  if (counted?.results.length) return { allowed: true };
  const blockedUntil = current?.results[0]?.blockedUntil ?? now;
  return { allowed: false, waitSeconds: Math.ceil((blockedUntil - now) / 1000) };
}

export const clearAttemptsStatement = (db: D1Database, hash: string): D1PreparedStatement =>
  db.prepare('DELETE FROM sign_in_attempts WHERE email_hash = ?').bind(hash);
