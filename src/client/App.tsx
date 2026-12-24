import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { Person } from '../shared/schemas.ts';
import { callApi, type Result } from './api.ts';
import { HelloPage } from './auth/HelloPage.tsx';
import { JoinPage } from './auth/JoinPage.tsx';
import { messageFor } from './auth/messages.ts';
import { SignInPage } from './auth/SignInPage.tsx';

type Session = { person: Person | null };

function onHashChange(notify: () => void) {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
}

const readInviteToken = () =>
  window.location.pathname === '/join' ? window.location.hash.slice(1) : null;

export function App() {
  const linkToken = useSyncExternalStore(onHashChange, readInviteToken);
  const [joined, setJoined] = useState<Person | null>(null);

  const finishJoining = useCallback((person: Person) => {
    window.history.replaceState(null, '', '/');
    setJoined(person);
  }, []);

  return (
    <main>
      {linkToken !== null && !joined ? (
        <JoinPage key={linkToken} token={linkToken} onSignedIn={finishJoining} />
      ) : (
        <Home joined={joined} />
      )}
    </main>
  );
}

function Home({ joined }: { joined: Person | null }) {
  const [session, setSession] = useState<Result<Session> | null>(
    joined && { ok: true, data: { person: joined } },
  );
  const show = (person: Person | null) => setSession({ ok: true, data: { person } });
  const load = useCallback(() => callApi<Session>('GET', '/session').then(setSession), []);

  useEffect(() => {
    if (!joined) void load();
  }, [joined, load]);

  if (!session) return <p>One moment...</p>;
  if (!session.ok) {
    return (
      <>
        <h1>ClipBox</h1>
        <p role="alert">{messageFor(session.error)}</p>
        <button type="button" className="main" onClick={() => void load()}>
          Try again
        </button>
      </>
    );
  }
  const { person } = session.data;
  if (person) return <HelloPage person={person} onSignedOut={() => show(null)} />;
  return <SignInPage onSignedIn={show} />;
}
