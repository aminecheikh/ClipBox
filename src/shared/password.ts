export type PasswordProblem = 'short' | 'long' | 'common';

const MIN_LENGTH = 12;
const MAX_LENGTH = 200;
const SUGGESTED_WORDS = 4;
const UINT32_RANGE = 2 ** 32;

const COMMON = new Set(
  `123456789012 1234567890123 1234567890123456 123123123123 123456123456 112233445566 987654321012
  password1234 password12345 password123456 passwordpassword password123! mypassword123 qwertyuiop12
  qwertyuiop123 qwertyuiop[] qwerty123456 qwertyqwerty 1q2w3e4r5t6y 1qaz2wsx3edc qazwsxedcrfv
  abcdefghijkl abcdefghijklmnop abc123abc123 abcd12345678 iloveyou1234 iloveyouforever
  letmeinletmein welcome12345 administrator changeme1234 clipboxclipbox`.split(/\s+/),
);

export function passwordProblem(password: string): PasswordProblem | null {
  const characters = Array.from(password);
  if (characters.length < MIN_LENGTH) return 'short';
  if (characters.length > MAX_LENGTH) return 'long';
  const isRepeated = new Set(characters).size === 1;
  return isRepeated || COMMON.has(password.toLowerCase()) ? 'common' : null;
}

/** Draws again when a value would make the first few results likelier than the others. */
function secureRandomBelow(limit: number): number {
  const fairRange = UINT32_RANGE - (UINT32_RANGE % limit);
  const [value = 0] = crypto.getRandomValues(new Uint32Array(1));
  return value < fairRange ? value % limit : secureRandomBelow(limit);
}

export function suggestPassword(
  words: readonly string[],
  randomBelow: (limit: number) => number = secureRandomBelow,
): string {
  return Array.from({ length: SUGGESTED_WORDS }, () => words[randomBelow(words.length)]).join(' ');
}
