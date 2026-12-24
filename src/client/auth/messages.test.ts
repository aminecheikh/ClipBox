import { expect, test } from 'vitest';
import { messageFor } from './messages.ts';

const BROKEN = 'Something broke on our side. Try again in a moment.';

test.each([
  [
    'wrong-sign-in',
    undefined,
    "That email and password don't match. Check both, or ask for a new link.",
  ],
  ['wait', 1, 'Too many tries. Try again in 1 minute.'],
  ['wait', 60, 'Too many tries. Try again in 1 minute.'],
  ['wait', 61, 'Too many tries. Try again in 2 minutes.'],
  ['link-expired', undefined, 'This link has worn out. Ask whoever sent it for a new one.'],
  ['offline', undefined, 'No connection. Check your internet and try again.'],
  ['server', undefined, BROKEN],
  ['bad-request', undefined, "That email doesn't look right. Check it and try again."],
  ['signed-out', undefined, 'You were signed out. Sign in again to carry on.'],
  ['full', undefined, 'The villa is full. Nobody else fits in for now.'],
  ['has-account', undefined, 'This character already has an account.'],
  ['forbidden', undefined, BROKEN],
  ['not-found', undefined, BROKEN],
] as const)('test_messageFor_when_%s_%s_says_so', (error, waitSeconds, message) => {
  expect(messageFor(error, waitSeconds)).toBe(message);
});
