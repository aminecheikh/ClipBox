import { pbkdf2Sync } from 'node:crypto';
import { expect, test } from 'vitest';
import { deriveKey } from './key.ts';

const expected = (password: string, email: string) =>
  pbkdf2Sync(password, `clipbox|v1|${email}`, 600_000, 32, 'sha256').toString('hex');

test('test_deriveKey_when_compared_with_node_matches', async () => {
  expect(await deriveKey('pool duck marshmallow', 'maya@example.test')).toBe(
    expected('pool duck marshmallow', 'maya@example.test'),
  );
});

test('test_deriveKey_when_email_has_capitals_and_spaces_gives_same_key', async () => {
  expect(await deriveKey('pool duck marshmallow', ' Maya@Example.test ')).toBe(
    expected('pool duck marshmallow', 'maya@example.test'),
  );
});

test('test_deriveKey_when_accents_are_typed_differently_gives_same_key', async () => {
  expect(await deriveKey('Zoe\u0308 swims at night', 'maya@example.test')).toBe(
    expected('Zo\u00eb swims at night', 'maya@example.test'),
  );
});
