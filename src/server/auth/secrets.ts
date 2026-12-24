import { normalizeEmail } from '../../shared/email.ts';

/** How long a link to pick a password works. */
export const LINK_LIFETIME_MS = 24 * 60 * 60 * 1000;

const TOKEN_BYTES = 32;
const SALT_BYTES = 16;

const randomBytes = (size: number) => crypto.getRandomValues(new Uint8Array(size));

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

export const randomToken = (): string =>
  btoa(String.fromCharCode(...randomBytes(TOKEN_BYTES)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

export const newSalt = (): string => toHex(randomBytes(SALT_BYTES));

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return toHex(new Uint8Array(digest));
}

/** One quick hash is enough, because the browser already did the slow part. */
export const hashKey = (key: string, salt: string): Promise<string> => sha256Hex(`${salt}:${key}`);

export const emailHash = (email: string): Promise<string> => sha256Hex(normalizeEmail(email));
