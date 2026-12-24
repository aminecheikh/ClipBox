import type { ErrorCode } from '../shared/schemas.ts';

const GIVE_UP_AFTER_MS = 15_000;

export type Failure = {
  ok: false;
  error: ErrorCode | 'offline';
  waitSeconds?: number;
  hint?: string;
};
export type Result<T> = { ok: true; data: T } | Failure;

async function send(method: string, path: string, body: object): Promise<Response> {
  // AbortSignal.timeout would be shorter, but older phones do not have it.
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), GIVE_UP_AFTER_MS);
  try {
    return await fetch(`/api${path}`, {
      method,
      signal: giveUp.signal,
      ...(method === 'GET'
        ? {}
        : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
  } finally {
    clearTimeout(timer);
  }
}

/** Never throws, so every page has to deal with the failure it gets back. */
export async function callApi<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body: object = {},
): Promise<Result<T>> {
  const res = await send(method, path, body).catch(() => null);
  if (!res) return { ok: false, error: 'offline' };
  if (res.status === 204) return { ok: true, data: null as T };
  const data = (await res.json().catch(() => null)) as (T & Partial<Failure>) | null;
  if (res.ok && data) return { ok: true, data };
  if (!data?.error) return { ok: false, error: 'server' };
  const { error, waitSeconds, hint } = data;
  return {
    ok: false,
    error,
    ...(waitSeconds === undefined ? {} : { waitSeconds }),
    ...(hint === undefined ? {} : { hint }),
  };
}

/** What to show after another try. A failed one does not take away what is there already. */
export const keepGood = <T>(known: Result<T> | null, next: Result<T> | null): Result<T> | null =>
  known?.ok && !next?.ok ? known : next;
