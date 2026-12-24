import { expect, test } from 'vitest';
import { normalizeEmail } from './email.ts';

test('test_normalizeEmail_when_typed_on_a_phone_trims_and_lowercases', () => {
  expect(normalizeEmail(' Maya@Example.TEST ')).toBe('maya@example.test');
});
