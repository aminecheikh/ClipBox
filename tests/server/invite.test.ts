import { env } from 'cloudflare:test';
import { expect, test } from 'vitest';
import { emailHash, sha256Hex } from '../../src/server/auth/secrets.ts';
import { findPersonByEmail, findPersonById } from '../../src/server/people/store.ts';
import { MAYA, invite, rows, setPassword } from './helpers.ts';

const DAY = 86_400_000;
const NOW = 1_800_000_000_000;

test('test_buildInvite_when_person_is_new_creates_person_and_link', async () => {
  const token = await invite({ email: ' Maya@Example.test ', now: NOW });
  const person = await findPersonByEmail(env.DB, MAYA);
  expect(person).toMatchObject({ name: 'Maya', role: 'friend', salt: null, keyHash: null });
  expect(await rows('SELECT * FROM links')).toEqual([
    {
      token_hash: await sha256Hex(token),
      person_id: person?.id,
      expires_at: NOW + DAY,
      used_at: null,
    },
  ]);
});

test('test_buildInvite_when_person_exists_keeps_them_and_replaces_old_links', async () => {
  await invite();
  const before = await findPersonByEmail(env.DB, MAYA);
  await setPassword(before?.id ?? '', 'salt', 'hash');
  const token = await invite({ name: 'Somebody else' });
  expect(await findPersonByEmail(env.DB, MAYA)).toEqual({
    ...before,
    salt: 'salt',
    keyHash: 'hash',
  });
  expect(await rows('SELECT token_hash FROM links')).toEqual([
    { token_hash: await sha256Hex(token) },
  ]);
});

test('test_buildInvite_when_friend_is_invited_as_owner_makes_them_owner', async () => {
  await invite();
  await invite({ role: 'owner' });
  expect(await findPersonByEmail(env.DB, MAYA)).toMatchObject({ role: 'owner' });
  await invite({ role: 'friend' });
  expect(await findPersonByEmail(env.DB, MAYA)).toMatchObject({ role: 'owner' });
});

test('test_buildInvite_when_called_clears_the_wait', async () => {
  await env.DB.prepare('INSERT INTO sign_in_attempts VALUES (?, 5, 0, 9)')
    .bind(await emailHash(MAYA))
    .run();
  await invite();
  expect(await rows('SELECT * FROM sign_in_attempts')).toEqual([]);
});

test('test_buildInvite_when_name_has_quotes_stores_it_exactly', async () => {
  const name = `O'Duck"); -- 🦆 سلام`;
  await invite({ name });
  expect((await findPersonByEmail(env.DB, MAYA))?.name).toBe(name);
});

test('test_invite_when_repeated_makes_one_character', async () => {
  await invite();
  await invite({ name: 'Somebody else' });
  const person = await findPersonByEmail(env.DB, MAYA);
  expect(await rows('SELECT name, person_id, look FROM characters')).toEqual([
    { name: 'Maya', person_id: person?.id, look: null },
  ]);
});

test('test_findPersonById_when_unknown_returns_null', async () => {
  await invite();
  const person = await findPersonByEmail(env.DB, MAYA);
  expect(await findPersonById(env.DB, person?.id ?? '')).toEqual(person);
  expect(await findPersonById(env.DB, 'nobody')).toBeNull();
});

test('test_people_when_removed_lose_links_and_sessions', async () => {
  await invite();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO sessions SELECT 'token', id, 1, 1 FROM people"),
    env.DB.prepare('DELETE FROM people'),
  ]);
  expect(
    await rows('SELECT person_id FROM links UNION ALL SELECT person_id FROM sessions'),
  ).toEqual([]);
});
