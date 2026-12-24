import { deriveKey } from '../../shared/key.ts';
import type { Person } from '../../shared/schemas.ts';
import { callApi } from '../api.ts';

export type SignIn = {
  path: '/session' | '/links/use';
  proof: { email: string } | { token: string; characterId: string };
  email: string;
  password: string;
};

/** Turns the password into its key and sends that. */
export async function requestSignIn({ path, proof, email, password }: SignIn) {
  const key = await deriveKey(password, email);
  const result = await callApi<{ person: Person }>('POST', path, { ...proof, key });
  const isLinkGone = !result.ok && result.error === 'link-expired';
  if (!isLinkGone) return result;
  // The link may have worked a moment ago while the answer got lost. Then this password is set.
  const retry = await callApi<{ person: Person }>('POST', '/session', { email, key });
  return retry.ok ? retry : result;
}
