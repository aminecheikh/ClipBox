import { expect, test } from 'vitest';
import { networkOf } from '../../src/server/auth/sign-in-limit.ts';
import { call, join, KEY, OTHER_KEY } from './api.ts';
import { MAYA, rows } from './helpers.ts';

const signInFrom = (address: string, email: string) =>
  call('POST', '/session', {
    body: { email, key: KEY },
    headers: { 'CF-Connecting-IP': address },
  });

test('test_signIn_when_one_network_tries_too_often_waits_and_writes_nothing', async () => {
  for (let i = 0; i < 10; i += 1) {
    expect((await signInFrom('192.0.2.1', `made-up-${i}@example.test`)).status).toBe(401);
  }
  const blocked = await signInFrom('192.0.2.1', 'one-more@example.test');
  expect([blocked.status, blocked.data]).toEqual([429, { error: 'wait', waitSeconds: 60 }]);
  expect(await rows('SELECT count(*) AS count FROM sign_in_attempts')).toEqual([{ count: 10 }]);
});

test('test_signIn_when_another_network_is_blocked_still_works', async () => {
  await join();
  for (let i = 0; i < 11; i += 1) await signInFrom('192.0.2.2', `made-up-${i}@example.test`);
  expect((await signInFrom('192.0.2.3', MAYA)).status).toBe(200);
});

test.each([
  ['192.0.2.7', '192.0.2.7'],
  ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2'],
  ['2001:db8:1:2:ffff::9', '2001:db8:1:2'],
  ['2001:db8::1', '2001:db8:0:0'],
  ['::1', '0:0:0:0'],
])('test_networkOf_when_address_is_%s_returns_%s', (address, network) => {
  expect(networkOf(address)).toBe(network);
});

test('test_changePassword_when_one_network_tries_too_often_waits', async () => {
  const { cookie } = await join();
  const headers = { 'CF-Connecting-IP': '192.0.2.4' };
  for (let i = 0; i < 10; i += 1) await signInFrom('192.0.2.4', `made-up-${i}@example.test`);
  const body = { key: KEY, newKey: OTHER_KEY };
  const { status, data } = await call('POST', '/me/password', { cookie, headers, body });
  expect([status, data]).toEqual([429, { error: 'wait', waitSeconds: 60 }]);
});
