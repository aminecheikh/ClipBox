import { expect, test } from 'vitest';
import { sameHash } from '../../src/server/auth/same-hash.ts';
import {
  emailHash,
  hashKey,
  newSalt,
  randomToken,
  sha256Hex,
} from '../../src/server/auth/secrets.ts';

const KEY = 'ab'.repeat(32);

test('test_sha256Hex_when_given_known_text_matches_the_standard', async () => {
  expect(await sha256Hex('abc')).toBe(
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
});

test('test_hashKey_when_salt_differs_gives_other_hash', async () => {
  const [one, again, other] = await Promise.all(
    ['salt one', 'salt one', 'salt two'].map((salt) => hashKey(KEY, salt)),
  );
  expect(one).toBe(again);
  expect(one).not.toBe(other);
});

test('test_emailHash_when_case_differs_is_the_same', async () => {
  expect(await emailHash(' Maya@Example.test')).toBe(await emailHash('maya@example.test'));
});

test('test_randomToken_when_called_has_43_url_safe_characters', () => {
  expect(randomToken()).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(randomToken()).not.toBe(randomToken());
});

test('test_newSalt_when_called_has_32_hex_characters', () => {
  expect(newSalt()).toMatch(/^[0-9a-f]{32}$/);
  expect(newSalt()).not.toBe(newSalt());
});

test('test_sameHash_when_compared_accepts_only_equal_text', () => {
  expect(sameHash(KEY, KEY)).toBe(true);
  expect(sameHash(KEY, `${KEY.slice(1)}c`)).toBe(false);
});

test('test_sameHash_when_lengths_differ_returns_false', () => {
  expect(sameHash(KEY, 'ab')).toBe(false);
});
