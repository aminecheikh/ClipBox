import { z } from 'zod';
import { normalizeEmail } from './email.ts';

const MAX_EMAIL_LENGTH = 254;

const token = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const key = z.string().regex(/^[0-9a-f]{64}$/);
const email = z.string().transform(normalizeEmail).pipe(z.email().max(MAX_EMAIL_LENGTH));

export const linkInput = z.strictObject({ token });
export const useLinkInput = z.strictObject({ token, key });
export const signInInput = z.strictObject({ email, key });

export type Person = { name: string; role: 'owner' | 'friend' };

export type ErrorCode =
  'bad-request' | 'forbidden' | 'not-found' | 'wrong-sign-in' | 'wait' | 'link-expired' | 'server';
