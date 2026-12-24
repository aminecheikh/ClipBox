import { emailHash, LINK_LIFETIME_MS, randomToken, sha256Hex } from './secrets.ts';

type LinkOwner = { personId: string };

/** Looking changes nothing, because chat apps open links to show a preview. */
export const findLink = async (
  db: D1Database,
  token: string,
  now: number,
): Promise<LinkOwner | null> =>
  db
    .prepare(
      `SELECT person_id AS personId FROM links
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`,
    )
    .bind(await sha256Hex(token), now)
    .first<LinkOwner>();

export const openLinksStatement = (db: D1Database, now: number): D1PreparedStatement =>
  db
    .prepare('SELECT person_id AS personId FROM links WHERE used_at IS NULL AND expires_at > ?')
    .bind(now);

/**
 * Makes a link that replaces older ones and ends a running wait. The first statement returns a row
 * only if the link was made, and the others do nothing without it. An owner never gets one here, so
 * a stolen owner session cannot take the account over.
 */
export async function makeLinkStatements(
  db: D1Database,
  person: { id: string; email: string },
  now: number,
): Promise<{ token: string; statements: D1PreparedStatement[] }> {
  const token = randomToken();
  const tokenHash = await sha256Hex(token);
  const isMade = 'EXISTS (SELECT 1 FROM links WHERE token_hash = ?1)';
  return {
    token,
    statements: [
      db
        .prepare(
          `INSERT INTO links (token_hash, person_id, expires_at)
           SELECT ?1, id, ?2 FROM people WHERE id = ?3 AND role = 'friend'
           RETURNING person_id`,
        )
        .bind(tokenHash, now + LINK_LIFETIME_MS, person.id),
      db
        .prepare(`DELETE FROM links WHERE person_id = ?2 AND token_hash <> ?1 AND ${isMade}`)
        .bind(tokenHash, person.id),
      db
        .prepare(`DELETE FROM sign_in_attempts WHERE email_hash = ?2 AND ${isMade}`)
        .bind(tokenHash, await emailHash(person.email)),
    ],
  };
}

type Redemption = {
  token: string;
  person: { id: string; email: string };
  salt: string;
  keyHash: string;
  now: number;
};

/**
 * Saves the password, ends old sessions and waits, and uses up the link. All of it happens or none
 * of it, so a failure never costs a friend their link. Only one of two uses at once can win.
 */
export async function redeemLink(db: D1Database, redemption: Redemption): Promise<boolean> {
  const { token, person, salt, keyHash, now } = redemption;
  const link = [await sha256Hex(token), now] as const;
  const isUsable = `EXISTS (
    SELECT 1 FROM links WHERE token_hash = ?1 AND used_at IS NULL AND expires_at > ?2)`;
  const results = await db.batch([
    db
      .prepare(`UPDATE people SET salt = ?3, key_hash = ?4 WHERE id = ?5 AND ${isUsable}`)
      .bind(...link, salt, keyHash, person.id),
    db
      .prepare(`DELETE FROM sessions WHERE person_id = ?3 AND ${isUsable}`)
      .bind(...link, person.id),
    db
      .prepare(`DELETE FROM sign_in_attempts WHERE email_hash = ?3 AND ${isUsable}`)
      .bind(...link, await emailHash(person.email)),
    db
      .prepare(
        `UPDATE links SET used_at = ?2
         WHERE token_hash = ?1 AND used_at IS NULL AND expires_at > ?2
         RETURNING person_id`,
      )
      .bind(...link),
  ]);
  return Boolean(results.at(-1)?.results.length);
}
