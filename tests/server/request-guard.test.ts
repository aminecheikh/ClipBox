import { SELF, env } from 'cloudflare:test';
import { afterEach, expect, test, vi } from 'vitest';
import { KEY, SITE, call } from './api.ts';
import { MAYA } from './helpers.ts';

afterEach(() => vi.restoreAllMocks());

const body = JSON.stringify({ email: MAYA, key: KEY });
const post = (headers: Record<string, string>, text = body) =>
  SELF.fetch(`${SITE}/api/session`, { method: 'POST', headers, body: text });

const JSON_TYPE = { 'Content-Type': 'application/json' };

test.each([
  ['plain text', { 'Content-Type': 'text/plain', Origin: SITE }],
  ['no origin', JSON_TYPE],
  ['another origin', { ...JSON_TYPE, Origin: 'https://evil.test' }],
  ['a cross-site mark', { ...JSON_TYPE, Origin: SITE, 'Sec-Fetch-Site': 'cross-site' }],
  ['a same-site mark', { ...JSON_TYPE, Origin: SITE, 'Sec-Fetch-Site': 'same-site' }],
])('test_guard_when_request_has_%s_returns_403', async (_name, headers) => {
  const res = await post(headers);
  expect([res.status, await res.json()]).toEqual([403, { error: 'forbidden' }]);
});

test.each([
  ['an older iPhone', {}],
  ['a current browser', { 'Sec-Fetch-Site': 'same-origin' }],
])('test_guard_when_request_is_from_%s_lets_it_through', async (_name, extra) => {
  const res = await post({ ...JSON_TYPE, Origin: SITE, ...extra });
  expect(await res.json()).toEqual({ error: 'wrong-sign-in' });
});

test.each([
  ['broken JSON', '{"email":'],
  ['the wrong shape', '{"email":"maya@example.test"}'],
  ['more than 16 KB', JSON.stringify({ email: MAYA, key: KEY, more: 'x'.repeat(17_000) })],
])('test_guard_when_body_is_%s_returns_400', async (_name, text) => {
  const res = await post({ ...JSON_TYPE, Origin: SITE }, text);
  expect([res.status, await res.json()]).toEqual([400, { error: 'bad-request' }]);
});

test('test_api_when_answering_is_never_cached', async () => {
  const answers = [
    await call('GET', '/session'),
    await call('GET', '/nope'),
    await call('POST', '/session'),
  ];
  expect(answers.map(({ headers }) => headers.get('Cache-Control'))).toEqual([
    'no-store',
    'no-store',
    'no-store',
  ]);
});

test('test_error_when_database_fails_hides_details', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  await env.DB.prepare('ALTER TABLE people RENAME TO away').run();
  const res = await call('POST', '/session', { body: { email: MAYA, key: KEY } });
  expect([res.status, res.data]).toEqual([500, { error: 'server' }]);
  expect(res.headers.get('Cache-Control')).toBe('no-store');
  expect(log).toHaveBeenCalledOnce();
  expect(JSON.stringify(log.mock.calls)).not.toMatch(new RegExp(`${KEY}|maya`, 'i'));
});
