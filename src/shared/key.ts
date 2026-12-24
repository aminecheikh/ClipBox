import { normalizeEmail } from './email.ts';

const ROUNDS = 600_000;
const KEY_BITS = 256;

/**
 * Turns a password into the key that is sent to the server. This is slow on purpose. It runs in the
 * browser because the free server plan has no time for it.
 */
export async function deriveKey(password: string, email: string): Promise<string> {
  const bytes = new TextEncoder();
  const secret = await crypto.subtle.importKey(
    'raw',
    bytes.encode(password.normalize('NFC')),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const salt = bytes.encode(`clipbox|v1|${normalizeEmail(email)}`);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS },
    secret,
    KEY_BITS,
  );
  return Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
