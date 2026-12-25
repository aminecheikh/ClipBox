import type { Context, MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { z } from 'zod';
import type { ErrorCode } from '../shared/schemas.ts';

const MAX_BODY_BYTES = 16 * 1024;
const READ_ONLY = new Set(['GET', 'HEAD']);

type FailureStatus = 400 | 401 | 403 | 404 | 409 | 410 | 429 | 500;

export const fail = (c: Context, status: FailureStatus, error: ErrorCode, details = {}) =>
  c.json({ error, ...details }, status);

/** Null if the body is not what the schema allows. */
export async function readBody<Schema extends z.ZodType>(c: Context, schema: Schema) {
  const body: unknown = await c.req.json().catch(() => null);
  return schema.safeParse(body).data ?? null;
}

/** Other websites cannot send JSON with our own origin, so they cannot act for a signed-in friend. */
function isFromOurOwnPage(c: Context): boolean {
  const fetchSite = c.req.header('Sec-Fetch-Site');
  return (
    c.req.header('Origin') === new URL(c.req.url).origin &&
    (fetchSite === undefined || fetchSite === 'same-origin') &&
    c.req.header('Content-Type')?.split(';')[0]?.trim() === 'application/json'
  );
}

export const requestGuard: MiddlewareHandler = async (c, next) => {
  c.header('Cache-Control', 'no-store');
  c.header('X-Content-Type-Options', 'nosniff');
  if (READ_ONLY.has(c.req.method) || isFromOurOwnPage(c)) return next();
  return fail(c, 403, 'forbidden');
};

export const smallBodiesOnly = bodyLimit({
  maxSize: MAX_BODY_BYTES,
  onError: (c) => fail(c, 400, 'bad-request'),
});
