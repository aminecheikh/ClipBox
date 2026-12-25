import { useState, type SubmitEvent } from 'react';
import type { Person } from '../../shared/schemas.ts';
import { FormEnd } from './FormEnd.tsx';
import { useSignIn } from './useSignIn.ts';

export function SignInPage({ onSignedIn }: { onSignedIn: (person: Person) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { isBusy, problem, setProblem, signIn } = useSignIn(onSignedIn);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!email.includes('@')) return setProblem('Type your email first.');
    if (!password) return setProblem('Type your password too.');
    void signIn({ path: '/session', proof: { email }, email, password });
  };

  return (
    <form onSubmit={submit} noValidate>
      <h1>Welcome back</h1>
      <label>
        Email
        <input
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>
      <label>
        Password
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      <FormEnd isBusy={isBusy} problem={problem} />
      <p className="hint">
        Forgot it, or never picked one? Ask whoever invited you for a new link.
      </p>
    </form>
  );
}
