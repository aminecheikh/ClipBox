import { env } from 'cloudflare:test';
import { Hono } from 'hono';
import { expect, test } from 'vitest';
import { requireSession, type SignedInApp } from '../../src/server/auth/routes.ts';
import { call, join, OTHER_KEY, signIn, whoAmI } from './api.ts';
import { invite, MAYA } from './helpers.ts';

const NOOR = 'noor@example.test';
const PERSON = { person: { name: 'Maya', role: 'friend' } };

test('test_signIn_when_right_returns_person_and_session', async () => {
  await join();
  const { status, data, cookie } = await signIn(' MAYA@example.test ');
  expect([status, data]).toEqual([200, PERSON]);
  expect(await whoAmI(cookie)).toEqual(PERSON);
});

test('test_signIn_when_email_is_unknown_answers_like_wrong_password', async () => {
  await join();
  await invite({ email: NOOR, name: 'Noor' });
  const attempts = [
    () => signIn('nobody@example.test'),
    () => signIn(MAYA, OTHER_KEY),
    () => signIn(NOOR),
  ];
  for (const attempt of attempts) {
    for (let i = 0; i < 5; i += 1) {
      const { status, data, headers } = await attempt();
      expect([status, data]).toEqual([401, { error: 'wrong-sign-in' }]);
      expect([...headers.keys()].sort()).toEqual([
        'cache-control',
        'content-type',
        'x-content-type-options',
      ]);
    }
    const blocked = await attempt();
    expect(blocked.status).toBe(429);
    expect(blocked.data).toEqual({ error: 'wait', waitSeconds: 60 });
  }
});

test('test_signIn_when_right_after_four_wrong_clears_the_count', async () => {
  await join();
  for (let round = 0; round < 2; round += 1) {
    for (let i = 0; i < 4; i += 1) expect((await signIn(MAYA, OTHER_KEY)).status).toBe(401);
    expect((await signIn(MAYA)).status).toBe(200);
  }
});

test('test_signIn_when_blocked_leaves_open_sessions_alone', async () => {
  const { cookie } = await join();
  for (let i = 0; i < 5; i += 1) await signIn(MAYA, OTHER_KEY);
  expect((await signIn(MAYA)).status).toBe(429);
  expect(await whoAmI(cookie)).toEqual(PERSON);
});

test('test_signOut_when_done_makes_the_old_cookie_useless', async () => {
  const { cookie } = await join();
  const out = await call('DELETE', '/session', { cookie });
  expect(out.status).toBe(204);
  expect(out.setCookie).toMatch(/^__Host-session=;.*Max-Age=0/);
  expect(await whoAmI(cookie)).toEqual({ person: null });
  expect((await call('DELETE', '/session')).status).toBe(204);
});

test('test_whoAmI_when_cookie_is_made_up_returns_nobody', async () => {
  expect(await whoAmI(`__Host-session=${'x'.repeat(43)}`)).toEqual({ person: null });
  expect(await whoAmI(null)).toEqual({ person: null });
});

test('test_requireSession_when_signed_out_returns_401', async () => {
  const app = new Hono<SignedInApp>().get('/secret', requireSession, (c) =>
    c.json({ personId: c.var.personId }),
  );
  const { cookie } = await join();
  const inside = await app.request('/secret', { headers: { Cookie: cookie ?? '' } }, env);
  expect(await inside.json()).toEqual({ personId: expect.any(String) as string });
  const outside = await app.request('/secret', {}, env);
  expect([outside.status, await outside.json()]).toEqual([401, { error: 'signed-out' }]);
});
