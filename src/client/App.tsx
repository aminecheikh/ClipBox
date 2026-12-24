import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { Look } from '../shared/look.ts';
import type { Person } from '../shared/schemas.ts';
import { callApi, type Failure, type Result } from './api.ts';
import { JoinPage } from './auth/JoinPage.tsx';
import { messageFor } from './auth/messages.ts';
import { SignInPage } from './auth/SignInPage.tsx';
import { PageBoundary } from './PageBoundary.tsx';
import { onRouteChange, readRoute, useRoute } from './route.ts';
import { SignedIn } from './SignedIn.tsx';
import { Sky } from './Sky.tsx';

type Visitor = { person: Person | null };

const readInviteToken = () => (readRoute() === 'join' ? window.location.hash.slice(1) : null);

/** Safari does not focus a button that is clicked, so a window could not give the focus back. */
function focusClickedButton({ target }: { target: EventTarget }) {
  if (target instanceof Element) target.closest('button')?.focus({ preventScroll: true });
}

export function App() {
  const [route, goTo] = useRoute();
  const linkToken = useSyncExternalStore(onRouteChange, readInviteToken);
  const [visitor, setVisitor] = useState<Result<Visitor> | null>(null);
  /** Who they tapped on the way in. The villa greets them once. */
  const [tapped, setTapped] = useState<Look | null>(null);

  const load = useCallback(() => {
    setVisitor(null);
    void callApi<Visitor>('GET', '/session').then(setVisitor);
  }, []);
  const isJoining = linkToken !== null;
  const isUnknown = visitor === null;
  useEffect(() => {
    if (!isJoining && isUnknown) load();
  }, [isJoining, isUnknown, load]);

  const show = (person: Person | null, look: Look | null = null) => {
    setVisitor({ ok: true, data: { person } });
    setTapped(look);
  };
  const finishJoining = (person: Person, look: Look | null) => {
    show(person, look);
    goTo('villa');
  };

  const page = () => {
    if (isJoining) return <JoinPage key={linkToken} token={linkToken} onSignedIn={finishJoining} />;
    if (!visitor) return <p className="plank notice">One moment...</p>;
    if (!visitor.ok) return <NoAnswer error={visitor.error} onTryAgain={load} />;
    const { person } = visitor.data;
    if (!person) return <SignInPage onSignedIn={show} />;
    return (
      <SignedIn
        person={person}
        route={route}
        tapped={tapped}
        onGreeted={() => setTapped(null)}
        onSignedInAgain={show}
        onSignedOut={() => {
          show(null);
          goTo('villa');
        }}
      />
    );
  };

  return (
    <div onClickCapture={focusClickedButton}>
      <Sky />
      <PageBoundary>{page()}</PageBoundary>
    </div>
  );
}

function NoAnswer({ error, onTryAgain }: { error: Failure['error']; onTryAgain: () => void }) {
  return (
    <main className="box">
      <h1>ClipBox</h1>
      <p role="alert">{messageFor(error)}</p>
      <button type="button" className="main" onClick={onTryAgain}>
        Try again
      </button>
    </main>
  );
}
