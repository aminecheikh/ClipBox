import { useState } from 'react';
import { messageFor } from '../auth/messages.ts';
import { PageHeading } from '../PageHeading.tsx';
import { goTo } from '../route.ts';
import { useSession } from '../session.ts';

export default function MyCharacterPage({ onSignedOut }: { onSignedOut: () => void }) {
  const { call } = useSession();
  const [problem, setProblem] = useState<string | null>(null);

  const signOut = async () => {
    const result = await call('DELETE', '/session');
    if (result.ok) onSignedOut();
    else setProblem(messageFor(result.error));
  };

  return (
    <main className="box">
      <PageHeading>My character</PageHeading>
      <p role="alert" className="problem">
        {problem}
      </p>
      <div className="row">
        <button type="button" onClick={() => goTo('villa')}>
          Back to the villa
        </button>
        <button type="button" onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
    </main>
  );
}
