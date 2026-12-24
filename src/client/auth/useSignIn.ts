import { useState } from 'react';
import { deriveKey } from '../../shared/key.ts';
import type { Person } from '../../shared/schemas.ts';
import { callApi, type Result } from '../api.ts';
import { messageFor } from './messages.ts';

type SignIn = {
  path: '/session' | '/links/use';
  proof: { email: string } | { token: string };
  email: string;
  password: string;
};

async function requestSignIn({ path, proof, email, password }: SignIn) {
  const key = await deriveKey(password, email);
  return callApi<{ person: Person }>('POST', path, { ...proof, key });
}

const BROKEN: Result<never> = { ok: false, error: 'server' };

/** Turns the password into its key, sends it, and keeps track of what the page should show. */
export function useSignIn(onSignedIn: (person: Person) => void) {
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const signIn = async (request: SignIn) => {
    setIsBusy(true);
    setProblem(null);
    const result = await requestSignIn(request).catch(() => BROKEN);
    setIsBusy(false);
    if (result.ok) onSignedIn(result.data.person);
    else setProblem(messageFor(result.error, result.waitSeconds));
  };

  return { isBusy, problem, setProblem, signIn };
}
