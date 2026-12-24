import type { Failure } from '../api.ts';

const SECONDS_PER_MINUTE = 60;

export function messageFor(error: Failure['error'], waitSeconds = 0): string {
  switch (error) {
    case 'wrong-sign-in':
      return "That email and password don't match. Check both, or ask for a new link.";
    case 'wait': {
      const minutes = Math.ceil(waitSeconds / SECONDS_PER_MINUTE);
      return `Too many tries. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`;
    }
    case 'link-expired':
      return 'This link has worn out. Ask whoever sent it for a new one.';
    case 'signed-out':
      return 'You were signed out. Sign in again to carry on.';
    case 'full':
      return 'The villa is full. Nobody else fits in for now.';
    case 'has-account':
      return 'This character already has an account.';
    case 'bad-request':
      return "That email doesn't look right. Check it and try again.";
    case 'offline':
      return 'No connection. Check your internet and try again.';
    default:
      return 'Something broke on our side. Try again in a moment.';
  }
}
