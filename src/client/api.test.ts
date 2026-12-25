import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { callApi, keepGood, type Result } from './api.ts';

const fetchMock = vi.fn<typeof fetch>();
const answer = (body: string | null, status: number) =>
  fetchMock.mockResolvedValue(new Response(body, { status }));

beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

test('test_callApi_when_answer_is_good_returns_data', async () => {
  answer('{"person":null}', 200);
  expect(await callApi('GET', '/session')).toEqual({ ok: true, data: { person: null } });
  expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/session');
});

test('test_callApi_when_sending_uses_json', async () => {
  answer('{}', 200);
  await callApi('POST', '/links/look', { token: 'abc' });
  expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"token":"abc"}',
  });
});

test('test_callApi_when_deleting_without_a_body_still_sends_json', async () => {
  answer(null, 204);
  expect(await callApi('DELETE', '/session')).toEqual({ ok: true, data: null });
  expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ body: '{}' });
});

test('test_callApi_when_server_refuses_returns_its_code', async () => {
  answer('{"error":"wait","waitSeconds":60}', 429);
  expect(await callApi('POST', '/session', {})).toEqual({
    ok: false,
    error: 'wait',
    waitSeconds: 60,
  });
});

test('test_callApi_when_name_is_another_one_returns_the_hint', async () => {
  answer('{"error":"other-name","hint":"N"}', 409);
  expect(await callApi('POST', '/links/claim', {})).toEqual({
    ok: false,
    error: 'other-name',
    hint: 'N',
  });
});

test.each([
  ['an HTML error page', '<h1>Oops</h1>', 502],
  ['JSON without a code', '{}', 500],
  ['HTML with a good status', '<h1>Hotel Wi-Fi</h1>', 200],
])('test_callApi_when_answer_is_%s_returns_server', async (_name, body, status) => {
  answer(body, status);
  expect(await callApi('GET', '/session')).toEqual({ ok: false, error: 'server' });
});

test('test_callApi_when_connection_fails_returns_offline', async () => {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
  expect(await callApi('GET', '/session')).toEqual({ ok: false, error: 'offline' });
});

test('test_callApi_when_nothing_comes_back_gives_up_after_15_seconds', async () => {
  vi.useFakeTimers();
  fetchMock.mockImplementation(
    (_url, init) =>
      new Promise((_resolve, reject) =>
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))),
      ),
  );
  const result = callApi('GET', '/session');
  await vi.advanceTimersByTimeAsync(14_900);
  expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(false);
  await vi.advanceTimersByTimeAsync(200);
  expect(await result).toEqual({ ok: false, error: 'offline' });
});

test('test_keepGood_when_a_later_try_fails_keeps_what_was_there', () => {
  const good: Result<string> = { ok: true, data: 'old' };
  const newer: Result<string> = { ok: true, data: 'new' };
  const bad: Result<string> = { ok: false, error: 'offline' };
  expect(keepGood(good, bad)).toBe(good);
  expect(keepGood(good, null)).toBe(good);
  expect(keepGood(good, newer)).toBe(newer);
  expect(keepGood(bad, null)).toBeNull();
  expect(keepGood(null, bad)).toBe(bad);
});
