import { z } from 'zod';
import { normalizeEmail } from './email.ts';
import type { Look } from './look.ts';
import { profileInput } from './profile.ts';

const MAX_EMAIL_LENGTH = 254;

const token = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const key = z.string().regex(/^[0-9a-f]{64}$/);
const email = z.string().transform(normalizeEmail).pipe(z.email().max(MAX_EMAIL_LENGTH));

export const linkInput = z.strictObject({ token });
export const useLinkInput = z.strictObject({ token, key });
export const signInInput = z.strictObject({ email, key });
export const characterId = z.uuid();
export const newFriendInput = z.strictObject({ name: profileInput.shape.name });
export const accountInput = z.strictObject({ email });
export const changePasswordInput = z.strictObject({ key, newKey: key });

export type Person = { name: string; role: 'owner' | 'friend' };

export type Character = { id: string; name: string; look: Look; lines: string[] };
export type Me = Character & { email: string; role: Person['role'] };
/** What the owner sees. Somebody who joined stays joined while a new link is open. */
export type Friend = Character & {
  account: {
    email: string;
    role: Person['role'];
    state: 'joined' | 'link-open' | 'no-link';
  } | null;
};
export type Villa = {
  me: { characterId: string; role: Person['role'] };
  characters: Character[];
  /** What is painted on things. Null if nothing is. */
  words: { tub: string | null };
};

export type ErrorCode =
  | 'bad-request'
  | 'signed-out'
  | 'forbidden'
  | 'not-found'
  | 'wrong-sign-in'
  | 'wait'
  | 'link-expired'
  | 'full'
  | 'has-account'
  | 'server';
