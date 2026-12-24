import { useState } from 'react';
import type { Person } from '../../shared/schemas.ts';
import { callApi } from '../api.ts';
import { messageFor } from './messages.ts';

export function HelloPage({ person, onSignedOut }: { person: Person; onSignedOut: () => void }) {
  const [problem, setProblem] = useState<string | null>(null);

  const signOut = async () => {
    const result = await callApi('DELETE', '/session');
    if (result.ok) onSignedOut();
    else setProblem(messageFor(result.error));
  };

  return (
    <>
      <h1>Hello, {person.name}!</h1>
      <p>You're in. The villa is still being built.</p>
      <p role="alert" className="problem">
        {problem}
      </p>
      <button type="button" onClick={() => void signOut()}>
        Sign out
      </button>
    </>
  );
}
