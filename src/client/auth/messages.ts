import type { Failure } from '../api.ts';

type Details = { waitSeconds?: number | undefined; hint?: string | undefined };

const SECONDS_PER_MINUTE = 60;

export function messageFor(error: Failure['error'], details: Details = {}): string {
  const { waitSeconds = 0, hint = '' } = details;
  switch (error) {
    case 'wrong-sign-in':
      return "That email and password don't match. Check both, or ask for a new link.";
    case 'wait': {
      const minutes = Math.ceil(waitSeconds / SECONDS_PER_MINUTE);
      return `Too many tries. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`;
    }
    case 'link-expired':
      return 'This link has worn out. Ask whoever sent it for a new one.';
    case 'not-you':
      return "That's not who this link is for. If you can't find yourself, ask for your own link.";
    case 'other-name':
      return `Hmm, I know you by another name. It starts with ${hint}.`;
    case 'other-character':
      return 'This page is about another character now. Copy your text if you want to keep it, then go back to the villa and open My character again.';
    case 'signed-out':
      return 'You were signed out. Sign in again to carry on.';
    case 'full':
      return 'The villa is full. Nobody else fits in for now.';
    case 'has-account':
      return 'This character already has an account.';
    case 'not-found':
      return "That character isn't here any more.";
    case 'forbidden':
      return 'Only the owner of the villa can do that.';
    case 'bad-request':
      return "That email doesn't look right. Check it and try again.";
    case 'offline':
      return 'No connection. Check your internet and try again.';
    default:
      return 'Something broke on our side. Try again in a moment.';
  }
}
