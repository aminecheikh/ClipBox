type PasswordChange = {
  personId: string;
  /** The device that asked. It stays signed in. */
  sessionTokenHash: string;
  oldHash: string;
  salt: string;
  keyHash: string;
};

/**
 * Replaces the password only if the one that was just checked is still the current one. The newer
 * password wins over a slow request. Ends the person's other sessions and open links with it.
 */
export async function replacePassword(db: D1Database, change: PasswordChange): Promise<boolean> {
  const { personId, sessionTokenHash, oldHash, salt, keyHash } = change;
  // The salt is new each time, so nobody else's request can have saved the same hash.
  const isReplaced = 'EXISTS (SELECT 1 FROM people WHERE id = ?1 AND key_hash = ?2)';
  const [replaced] = await db.batch([
    db
      .prepare(
        'UPDATE people SET salt = ?1, key_hash = ?2 WHERE id = ?3 AND key_hash = ?4 RETURNING id',
      )
      .bind(salt, keyHash, personId, oldHash),
    db
      .prepare(`DELETE FROM sessions WHERE person_id = ?1 AND token_hash <> ?3 AND ${isReplaced}`)
      .bind(personId, keyHash, sessionTokenHash),
    db
      .prepare(`DELETE FROM links WHERE person_id = ?1 AND used_at IS NULL AND ${isReplaced}`)
      .bind(personId, keyHash),
  ]);
  return Boolean(replaced?.results.length);
}
