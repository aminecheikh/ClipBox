import { z } from 'zod';
import { normalizeEmail } from './email.ts';
import type { Look } from './look.ts';
import { profileInput } from './profile.ts';

const MAX_EMAIL_LENGTH = 254;
const MAX_TYPED_NAME = 200;

const token = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const key = z.string().regex(/^[0-9a-f]{64}$/);
const email = z.string().transform(normalizeEmail).pipe(z.email().max(MAX_EMAIL_LENGTH));

export const characterId = z.uuid();
export const linkInput = z.strictObject({ token });
/** Any name may be typed. A wrong one gets a hint instead of an error about its length. */
export const claimInput = z.strictObject({
  token,
  characterId,
  name: z.string().max(MAX_TYPED_NAME),
});
export const useLinkInput = z.strictObject({ token, key, characterId });
export const signInInput = z.strictObject({ email, key });
export const newFriendInput = z.strictObject({ name: profileInput.shape.name });
/** `from` is the character an existing account gives up. Without it, nothing moves. */
export const accountInput = z.strictObject({ email, from: characterId.optional() });
/** `id` is the character on the page, so a save never lands on another one. */
export const saveMeInput = profileInput.extend({ id: characterId });
export const changePasswordInput = z.strictObject({ key, newKey: key });

export type Person = { name: string; role: 'owner' | 'friend' };

export type Character = { id: string; name: string; look: Look; lines: string[] };
export type Me = Character & { email: string; role: Person['role'] };
/** What visitors may know about somebody. */
export type CrewMember = { id: string; look: Look };
export type Invited = { characterId: string; name: string; email: string; look: Look };
/** Nobody can recognise a starter look, so then the link says at once who is invited. */
export type LinkAnswer = { crew: CrewMember[] } | { invited: Invited };

/** What the owner sees. Somebody who joined stays joined while a new link is open. */
export type Friend = Character & {
  account: {
    email: string;
    role: Person['role'];
    state: 'joined' | 'link-open' | 'no-link';
  } | null;
};
/** The character an email has already. Without a look of its own it goes when the account moves. */
export type KnownFriend = { id: string; name: string; lines: string[]; hasOwnLook: boolean };
/** A link for somebody new, nothing after a move, or a question before one. */
export type GivenAccount = { token: string | null } | { known: KnownFriend };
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
  | 'not-you'
  | 'other-name'
  | 'other-character'
  | 'full'
  | 'has-account'
  | 'server';
