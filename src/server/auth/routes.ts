import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { z } from 'zod';
import { linkInput, signInInput, useLinkInput, type Person } from '../../shared/schemas.ts';
import {
  findPersonByEmail,
  findPersonById,
  savePasswordStatement,
  type PersonRow,
} from '../people/store.ts';
import { fail } from '../request-guard.ts';
import { clearAttemptsStatement, reserveAttempt } from './attempts.store.ts';
import { claimLink, findLink } from './links.store.ts';
import { sameHash } from './same-hash.ts';
import { emailHash, hashKey, newSalt } from './secrets.ts';
import { endSession, endSessionsStatement, readSession, startSession } from './sessions.store.ts';

export type SignedInApp = { Bindings: Env; Variables: { personId: string } };
type App = { Bindings: Env };

const COOKIE = 'session';
const COOKIE_LIFETIME_SECONDS = 365 * 24 * 60 * 60;
/** Compared when nobody has the email, so the answer takes the same work. No key hashes to this. */
const NOBODY = { salt: '0'.repeat(32), keyHash: '0'.repeat(64) };

const publicPerson = ({ name, role }: PersonRow): Person => ({ name, role });

async function readBody<Schema extends z.ZodType>(c: Context, schema: Schema) {
  const body: unknown = await c.req.json().catch(() => null);
  return schema.safeParse(body).data ?? null;
}

async function signInAs(c: Context<App>, person: PersonRow, keyHash: string) {
  const token = await startSession(c.env.DB, { id: person.id, keyHash }, Date.now());
  if (!token) return fail(c, 401, 'wrong-sign-in');
  setCookie(c, COOKIE, token, {
    prefix: 'host',
    path: '/',
    secure: true,
    httpOnly: true,
    sameSite: 'Lax',
    maxAge: COOKIE_LIFETIME_SECONDS,
  });
  return c.json({ person: publicPerson(person) });
}

async function currentSession<E extends App>(c: Context<E>) {
  const token = getCookie(c, COOKIE, 'host');
  return token ? readSession(c.env.DB, token, Date.now()) : null;
}

export const requireSession: MiddlewareHandler<SignedInApp> = async (c, next) => {
  const session = await currentSession(c);
  if (!session) return fail(c, 401, 'forbidden');
  c.set('personId', session.personId);
  return next();
};

export const authRoutes = new Hono<App>()
  .post('/links/look', async (c) => {
    const input = await readBody(c, linkInput);
    if (!input) return fail(c, 400, 'bad-request');
    const link = await findLink(c.env.DB, input.token, Date.now());
    const person = link && (await findPersonById(c.env.DB, link.personId));
    return person
      ? c.json({ name: person.name, email: person.email })
      : fail(c, 410, 'link-expired');
  })
  .post('/links/use', async (c) => {
    const input = await readBody(c, useLinkInput);
    if (!input) return fail(c, 400, 'bad-request');
    const db = c.env.DB;
    const link = await claimLink(db, input.token, Date.now());
    const person = link && (await findPersonById(db, link.personId));
    if (!person) return fail(c, 410, 'link-expired');
    const salt = newSalt();
    const keyHash = await hashKey(input.key, salt);
    await db.batch([
      savePasswordStatement(db, person.id, salt, keyHash),
      endSessionsStatement(db, person.id),
      clearAttemptsStatement(db, await emailHash(person.email)),
    ]);
    return signInAs(c, person, keyHash);
  })
  .post('/session', async (c) => {
    const input = await readBody(c, signInInput);
    if (!input) return fail(c, 400, 'bad-request');
    const db = c.env.DB;
    const attempt = await reserveAttempt(db, input.email, Date.now());
    if (!attempt.allowed) return fail(c, 429, 'wait', { waitSeconds: attempt.waitSeconds });
    const person = await findPersonByEmail(db, input.email);
    const keyHash = await hashKey(input.key, person?.salt ?? NOBODY.salt);
    const isRight = sameHash(keyHash, person?.keyHash ?? NOBODY.keyHash);
    if (!person || !isRight) return fail(c, 401, 'wrong-sign-in');
    await clearAttemptsStatement(db, await emailHash(input.email)).run();
    return signInAs(c, person, keyHash);
  })
  .get('/session', async (c) => {
    const session = await currentSession(c);
    const person = session && (await findPersonById(c.env.DB, session.personId));
    return c.json({ person: person ? publicPerson(person) : null });
  })
  .delete('/session', async (c) => {
    const token = getCookie(c, COOKIE, 'host');
    if (token) await endSession(c.env.DB, token);
    deleteCookie(c, COOKIE, { prefix: 'host', path: '/', secure: true });
    return c.body(null, 204);
  });
