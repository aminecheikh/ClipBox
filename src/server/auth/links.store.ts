import { sha256Hex } from './secrets.ts';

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

/** Checks and marks the link in one statement, so only one of two uses at once can win. */
export const claimLink = async (
  db: D1Database,
  token: string,
  now: number,
): Promise<LinkOwner | null> =>
  db
    .prepare(
      `UPDATE links SET used_at = ?2
       WHERE token_hash = ?1 AND used_at IS NULL AND expires_at > ?2
       RETURNING person_id AS personId`,
    )
    .bind(await sha256Hex(token), now)
    .first<LinkOwner>();
