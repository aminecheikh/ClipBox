import { expect, test } from 'vitest';
import { linkInput, signInInput, useLinkInput } from './schemas.ts';

const token = 'aB3_-'.repeat(8) + 'xyz';
const key = '0123456789abcdef'.repeat(4);
const longEmail = `${'m'.repeat(242)}@example.test`;

test('test_schemas_when_input_is_right_accept_it', () => {
  expect(linkInput.safeParse({ token }).success).toBe(true);
  expect(useLinkInput.safeParse({ token, key }).success).toBe(true);
  expect(signInInput.parse({ email: ' Maya@Example.test ', key }).email).toBe('maya@example.test');
});

test.each([
  ['a short token', linkInput, { token: token.slice(1) }],
  ['a token with other characters', linkInput, { token: `${token.slice(1)}!` }],
  ['an extra field', linkInput, { token, admin: true }],
  ['an uppercase key', useLinkInput, { token, key: key.toUpperCase() }],
  ['a missing key', useLinkInput, { token }],
  ['a 255 character email', signInInput, { email: longEmail, key }],
  ['an email without an at sign', signInInput, { email: 'maya', key }],
])('test_schemas_when_given_%s_reject_it', (_name, schema, input) => {
  expect(schema.safeParse(input).success).toBe(false);
});

test('test_schemas_when_email_has_254_characters_accept_it', () => {
  expect(longEmail).toHaveLength(255);
  expect(signInInput.safeParse({ email: longEmail.slice(1), key }).success).toBe(true);
});
