import { env } from 'cloudflare:test';
import { expect, test, vi } from 'vitest';
import type { Look } from '../../src/shared/look.ts';
import { call, join, KEY, OTHER_KEY, signIn, useLink, whoAmI } from './api.ts';
import { invite, MAYA, rows } from './helpers.ts';

const DAY = 86_400_000;
const EXPIRED = [410, { error: 'link-expired' }];
const look = (token: string) => call('POST', '/links/look', { body: { token } });

test('test_look_when_opened_three_times_link_still_works', async () => {
  const token = await invite();
  for (let i = 0; i < 3; i += 1) {
    const { status, data } = await look(token);
    expect([status, data]).toEqual([
      200,
      { name: 'Maya', email: MAYA, look: expect.any(Object) as Look },
    ]);
  }
  expect((await useLink(token)).status).toBe(200);
});

test('test_use_when_link_is_good_signs_in', async () => {
  const { status, data, cookie } = await useLink(await invite({ role: 'owner' }));
  expect([status, data]).toEqual([200, { person: { name: 'Maya', role: 'owner' } }]);
  expect(await whoAmI(cookie)).toEqual({ person: { name: 'Maya', role: 'owner' } });
});

test('test_use_when_sent_twice_at_once_succeeds_once', async () => {
  const token = await invite();
  const answers = await Promise.all([useLink(token), useLink(token, OTHER_KEY)]);
  expect(answers.map(({ status }) => status).sort()).toEqual([200, 410]);
  expect(await rows('SELECT person_id FROM sessions')).toHaveLength(1);
});

test('test_use_when_saving_fails_link_still_works_afterwards', async () => {
  const token = await invite();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  await env.DB.prepare(
    "CREATE TRIGGER broken BEFORE UPDATE ON people BEGIN SELECT RAISE(ABORT, 'broken'); END",
  ).run();
  expect((await useLink(token)).status).toBe(500);
  await env.DB.prepare('DROP TRIGGER broken').run();
  expect((await useLink(token)).status).toBe(200);
});

test('test_use_when_link_was_used_changes_nothing', async () => {
  const token = await invite();
  const { cookie } = await useLink(token);
  await useLink(token, OTHER_KEY);
  expect(await whoAmI(cookie)).toEqual({ person: { name: 'Maya', role: 'friend' } });
  expect((await signIn(MAYA, KEY)).status).toBe(200);
});

test('test_use_when_link_is_old_returns_410', async () => {
  const token = await invite({ now: Date.now() - DAY - 1000 });
  const [looked, used] = [await look(token), await useLink(token)];
  expect([looked.status, looked.data]).toEqual(EXPIRED);
  expect([used.status, used.data]).toEqual(EXPIRED);
});

test('test_use_when_link_was_used_returns_410', async () => {
  const token = await invite();
  await useLink(token);
  const [looked, used] = [await look(token), await useLink(token, OTHER_KEY)];
  expect([looked.status, used.status]).toEqual([410, 410]);
  expect((await signIn(MAYA)).status).toBe(200);
});

test('test_use_when_link_was_replaced_returns_410', async () => {
  const token = await invite();
  await invite();
  expect((await useLink(token)).status).toBe(410);
});

test('test_use_when_password_is_reset_ends_other_sessions', async () => {
  const old = await join();
  const renewed = await useLink(await invite(), OTHER_KEY);
  expect(await whoAmI(old.cookie)).toEqual({ person: null });
  expect(await whoAmI(renewed.cookie)).toEqual({ person: { name: 'Maya', role: 'friend' } });
  expect((await signIn(MAYA, KEY)).status).toBe(401);
  expect((await signIn(MAYA, OTHER_KEY)).status).toBe(200);
});

test('test_use_when_done_stores_neither_key_nor_token', async () => {
  const token = await invite();
  await useLink(token);
  expect(await rows('SELECT id FROM people WHERE key_hash IS NOT NULL')).toHaveLength(1);
  const stored = JSON.stringify([
    await rows('SELECT * FROM people'),
    await rows('SELECT * FROM links'),
  ]);
  expect(stored).not.toContain(KEY);
  expect(stored).not.toContain(token);
});

test('test_cookie_when_set_is_locked_down', async () => {
  const { setCookie } = await join();
  const [pair, ...attributes] = (setCookie ?? '').split('; ');
  expect(pair).toMatch(/^__Host-session=[A-Za-z0-9_-]{43}$/);
  expect(attributes.sort()).toEqual([
    'HttpOnly',
    'Max-Age=31536000',
    'Path=/',
    'SameSite=Lax',
    'Secure',
  ]);
});

test('test_invite_when_the_account_was_removed_needs_a_new_password', async () => {
  const before = await join();
  await env.DB.prepare('DELETE FROM people WHERE email = ?').bind(MAYA).run();
  const token = await invite();
  expect(await whoAmI(before.cookie)).toEqual({ person: null });
  expect(
    (await call('POST', '/links/look', { body: { token }, cookie: before.cookie })).status,
  ).toBe(200);
  expect((await signIn(MAYA)).status).toBe(401);
  expect((await useLink(token, OTHER_KEY)).status).toBe(200);
  expect((await signIn(MAYA)).status).toBe(401);
  expect((await signIn(MAYA, OTHER_KEY)).status).toBe(200);
});
