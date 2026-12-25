import { env } from 'cloudflare:test';
import { beforeEach, expect, test } from 'vitest';
import { sha256Hex } from '../../src/server/auth/secrets.ts';
import { endSession, readSession, startSession } from '../../src/server/auth/sessions.store.ts';
import { findPersonByEmail } from '../../src/server/people/store.ts';
import { MAYA, invite, rows, setPassword } from './helpers.ts';

const DAY = 86_400_000;
const NOW = 1_800_000_000_000;
let personId = '';
let maya = { id: '', keyHash: 'hash' };

beforeEach(async () => {
  await invite();
  personId = (await findPersonByEmail(env.DB, MAYA))?.id ?? '';
  maya = { id: personId, keyHash: 'hash' };
  await setPassword(personId, 'salt', 'hash');
});

async function start(now: number): Promise<string> {
  const token = await startSession(env.DB, maya, now);
  if (!token) throw new Error('No session was started');
  return token;
}

const lastVisits = () => rows<{ last_visit_at: number }>('SELECT last_visit_at FROM sessions');

test('test_readSession_when_not_visited_ends_after_90_days', async () => {
  const token = await start(NOW);
  expect(await readSession(env.DB, token, NOW + 91 * DAY)).toBeNull();
  expect(await readSession(env.DB, token, NOW + 89 * DAY)).toEqual({
    personId,
    tokenHash: await sha256Hex(token),
  });
});

test('test_readSession_when_visited_often_still_ends_after_a_year', async () => {
  const token = await start(NOW);
  for (let day = 30; day <= 360; day += 30) {
    expect(await readSession(env.DB, token, NOW + day * DAY)).toEqual({
      personId,
      tokenHash: await sha256Hex(token),
    });
  }
  expect(await readSession(env.DB, token, NOW + 364 * DAY)).toEqual({
    personId,
    tokenHash: await sha256Hex(token),
  });
  expect(await readSession(env.DB, token, NOW + 366 * DAY)).toBeNull();
});

test('test_readSession_when_read_often_notes_the_visit_once_a_day', async () => {
  const token = await start(NOW);
  await readSession(env.DB, token, NOW + DAY / 2);
  expect(await lastVisits()).toEqual([{ last_visit_at: NOW }]);
  await readSession(env.DB, token, NOW + DAY + 1);
  expect(await lastVisits()).toEqual([{ last_visit_at: NOW + DAY + 1 }]);
});

test('test_startSession_when_called_stores_no_token', async () => {
  const token = await start(NOW);
  expect(JSON.stringify(await rows('SELECT * FROM sessions'))).not.toContain(token);
});

test('test_startSession_when_old_sessions_exist_removes_them', async () => {
  await start(NOW);
  await start(NOW + 50 * DAY);
  await start(NOW + 100 * DAY);
  expect(await lastVisits()).toHaveLength(2);
});

test('test_endSession_when_called_ends_only_that_one', async () => {
  const phone = await start(NOW);
  const laptop = await start(NOW);
  await endSession(env.DB, phone);
  expect(await readSession(env.DB, phone, NOW)).toBeNull();
  expect(await readSession(env.DB, laptop, NOW)).toEqual({
    personId,
    tokenHash: await sha256Hex(laptop),
  });
});

test('test_startSession_when_password_changed_meanwhile_starts_nothing', async () => {
  await setPassword(personId, 'new salt', 'new hash');
  expect(await startSession(env.DB, maya, NOW)).toBeNull();
  expect(await lastVisits()).toEqual([]);
});
