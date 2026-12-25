import { SELF } from 'cloudflare:test';
import { characterOf, invite } from './helpers.ts';

export const SITE = 'https://clipbox.test';
export const KEY = 'ab'.repeat(32);
export const OTHER_KEY = 'cd'.repeat(32);

type Call = { body?: unknown; cookie?: string | null; headers?: Record<string, string> };

/** Calls the API the way our own page would. */
export async function call(method: string, path: string, { body, cookie, headers }: Call = {}) {
  const res = await SELF.fetch(`${SITE}/api${path}`, {
    method,
    headers: {
      ...(method === 'GET' ? {} : { 'Content-Type': 'application/json', Origin: SITE }),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    ...(method === 'GET' ? {} : { body: JSON.stringify(body ?? {}) }),
  });
  const text = await res.text();
  const setCookie = res.headers.get('Set-Cookie');
  return {
    status: res.status,
    headers: res.headers,
    data: (text ? JSON.parse(text) : null) as unknown,
    setCookie,
    cookie: setCookie?.split(';')[0] ?? null,
  };
}

/** Uses the link as the character it was made for. */
export const useLink = async (token: string, key = KEY) =>
  call('POST', '/links/use', { body: { token, key, characterId: await characterOf(token) } });

export const signIn = (email: string, key = KEY) =>
  call('POST', '/session', { body: { email, key } });

export const whoAmI = async (cookie: string | null) =>
  (await call('GET', '/session', { cookie })).data;

/** Somebody who already picked KEY as their password's key. */
export async function join(email?: string) {
  return useLink(await invite(email ? { email } : {}));
}
