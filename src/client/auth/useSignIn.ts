import { useState } from 'react';
import type { Person } from '../../shared/schemas.ts';
import type { Result } from '../api.ts';
import { messageFor } from './messages.ts';
import { requestSignIn, type SignIn } from './sign-in-request.ts';

const BROKEN: Result<never> = { ok: false, error: 'server' };

/** Signs in and keeps track of what the page should show. */
export function useSignIn(onSignedIn: (person: Person) => void) {
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const signIn = async (request: SignIn) => {
    setIsBusy(true);
    setProblem(null);
    const result = await requestSignIn(request).catch(() => BROKEN);
    setIsBusy(false);
    if (result.ok) onSignedIn(result.data.person);
    else setProblem(messageFor(result.error, result));
  };

  return { isBusy, problem, setProblem, signIn };
}
