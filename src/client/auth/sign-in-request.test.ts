import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { requestSignIn } from './sign-in-request.ts';

const fetchMock = vi.fn<typeof fetch>();
const answer = (body: object, status: number) => new Response(JSON.stringify(body), { status });
const NOOR = { person: { name: 'Noor', role: 'friend' } };
const byLink = {
  path: '/links/use',
  proof: { token: 't', characterId: 'c' },
  email: 'noor@example.test',
  password: 'the duck stole my towel',
} as const;

beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

test('test_requestSignIn_when_asked_never_sends_the_password_itself', async () => {
  fetchMock.mockResolvedValue(answer(NOOR, 200));
  expect(await requestSignIn(byLink)).toEqual({ ok: true, data: NOOR });
  const body = fetchMock.mock.calls[0]?.[1]?.body as string;
  expect(body).not.toContain('duck');
  expect(JSON.parse(body)).toEqual({
    ...{ token: 't', characterId: 'c', key: expect.stringMatching(/^[0-9a-f]{64}$/) as string },
  });
});

test('test_requestSignIn_when_the_link_worked_a_moment_ago_signs_in_with_the_password', async () => {
  fetchMock
    .mockResolvedValueOnce(answer({ error: 'link-expired' }, 410))
    .mockResolvedValueOnce(answer(NOOR, 200));
  expect(await requestSignIn(byLink)).toEqual({ ok: true, data: NOOR });
  expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/session');
});

test('test_requestSignIn_when_the_link_is_really_gone_says_so', async () => {
  fetchMock
    .mockResolvedValueOnce(answer({ error: 'link-expired' }, 410))
    .mockResolvedValueOnce(answer({ error: 'wrong-sign-in' }, 401));
  expect(await requestSignIn(byLink)).toEqual({ ok: false, error: 'link-expired' });
});
