import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import {
  changePasswordInput,
  claimInput,
  linkInput,
  signInInput,
  useLinkInput,
  type Person,
} from '../../shared/schemas.ts';
import { firstLetter, isSameName } from '../../shared/same-name.ts';
import { readCrew, readInvited } from '../characters/store.ts';
import { findPersonByEmail, findPersonById } from '../people/store.ts';
import { fail, readBody } from '../request-guard.ts';
import { clearAttemptsStatement, reserveAttempt } from './attempts.store.ts';
import { findLink, redeemLink } from './links.store.ts';
import { replacePassword } from './password.store.ts';
import { sameHash } from './same-hash.ts';
import { emailHash, hashKey, newSalt } from './secrets.ts';
import { endSession, readSession, startSession } from './sessions.store.ts';
import { limitSignIns } from './sign-in-limit.ts';

export type SignedInApp = { Bindings: Env; Variables: { personId: string; tokenHash: string } };
type App = { Bindings: Env };

const COOKIE = 'session';
const COOKIE_LIFETIME_SECONDS = 365 * 24 * 60 * 60;
/** Compared when nobody has the email, so the answer takes the same work. No key hashes to this. */
const NOBODY = { salt: '0'.repeat(32), keyHash: '0'.repeat(64) };

const publicPerson = ({ name, role }: Person): Person => ({ name, role });

async function signInAs(c: Context<App>, person: Person & { id: string }, keyHash: string) {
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
  if (!session) return fail(c, 401, 'signed-out');
  c.set('personId', session.personId);
  c.set('tokenHash', session.tokenHash);
  return next();
};

/** Comes after requireSession. Reads the role each time, so losing it counts at once. */
export const requireOwner: MiddlewareHandler<SignedInApp> = async (c, next) => {
  const person = await findPersonById(c.env.DB, c.var.personId);
  return person?.role === 'owner' ? next() : fail(c, 403, 'forbidden');
};

/** The old password is needed, so a stolen session cannot lock its owner out. */
async function changePassword(c: Context<SignedInApp>) {
  const input = await readBody(c, changePasswordInput);
  if (!input) return fail(c, 400, 'bad-request');
  const db = c.env.DB;
  const person = await findPersonById(db, c.var.personId);
  if (!person) return fail(c, 401, 'signed-out');
  const attempt = await reserveAttempt(db, person.email, Date.now());
  if (!attempt.allowed) return fail(c, 429, 'wait', { waitSeconds: attempt.waitSeconds });
  const isNow = (hash: string) => sameHash(hash, person.keyHash ?? NOBODY.keyHash);
  const oldHash = await hashKey(input.key, person.salt ?? NOBODY.salt);
  if (!isNow(oldHash)) {
    // Whoever tries again after a lost answer has the new password already.
    const isDone = isNow(await hashKey(input.newKey, person.salt ?? NOBODY.salt));
    return isDone ? c.body(null, 204) : fail(c, 401, 'wrong-sign-in');
  }
  const salt = newSalt();
  const isReplaced = await replacePassword(db, {
    personId: person.id,
    sessionTokenHash: c.var.tokenHash,
    oldHash,
    salt,
    keyHash: await hashKey(input.newKey, salt),
  });
  if (!isReplaced) return fail(c, 401, 'wrong-sign-in');
  await clearAttemptsStatement(db, await emailHash(person.email)).run();
  return c.body(null, 204);
}

/** Null if the link is worn out. */
async function findInvited(db: D1Database, token: string) {
  const link = await findLink(db, token, Date.now());
  const found = link && (await readInvited(db, link.personId));
  return found && { ...found, personId: link.personId };
}

export const authRoutes = new Hono<App>()
  .post('/links/look', async (c) => {
    const input = await readBody(c, linkInput);
    if (!input) return fail(c, 400, 'bad-request');
    const found = await findInvited(c.env.DB, input.token);
    if (!found) return fail(c, 410, 'link-expired');
    return c.json(
      found.hasOwnLook ? { crew: await readCrew(c.env.DB) } : { invited: found.invited },
    );
  })
  .post('/links/claim', async (c) => {
    const input = await readBody(c, claimInput);
    if (!input) return fail(c, 400, 'bad-request');
    const found = await findInvited(c.env.DB, input.token);
    if (!found) return fail(c, 410, 'link-expired');
    const { invited } = found;
    if (invited.characterId !== input.characterId) return fail(c, 409, 'not-you');
    return isSameName(input.name, invited.name)
      ? c.json({ invited })
      : fail(c, 409, 'other-name', { hint: firstLetter(invited.name) });
  })
  .post('/links/use', async (c) => {
    const input = await readBody(c, useLinkInput);
    if (!input) return fail(c, 400, 'bad-request');
    const db = c.env.DB;
    const found = await findInvited(db, input.token);
    if (!found) return fail(c, 410, 'link-expired');
    const { invited, role, personId: id } = found;
    if (invited.characterId !== input.characterId) return fail(c, 409, 'not-you');
    const salt = newSalt();
    const keyHash = await hashKey(input.key, salt);
    const isRedeemed = await redeemLink(db, {
      token: input.token,
      person: { id, email: invited.email },
      salt,
      keyHash,
      now: Date.now(),
    });
    if (!isRedeemed) return fail(c, 410, 'link-expired');
    return signInAs(c, { id, name: invited.name, role }, keyHash);
  })
  .post('/me/password', requireSession, limitSignIns, changePassword)
  .post('/session', limitSignIns, async (c) => {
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
