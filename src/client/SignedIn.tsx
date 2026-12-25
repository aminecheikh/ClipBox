import { lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import type { Look } from '../shared/look.ts';
import type { Person } from '../shared/schemas.ts';
import { callApi } from './api.ts';
import { SignInForm } from './auth/SignInForm.tsx';
import { Dialog } from './Dialog.tsx';
import type { Route } from './route.ts';
import { SessionContext, type Session } from './session.ts';

/** Visitors never load these. */
const VillaPage = lazy(() => import('./villa/VillaPage.tsx'));
const FriendsPage = lazy(() => import('./people/FriendsPage.tsx'));
const MyCharacterPage = lazy(() => import('./people/MyCharacterPage.tsx'));

type Props = {
  person: Person;
  route: Route;
  tapped: Look | null;
  onGreeted: () => void;
  onSignedInAgain: (person: Person) => void;
  onSignedOut: () => void;
};

/** Knows when the session ends, and whose page is open then. */
function useVisits(onSignedInAgain: (person: Person) => void) {
  const [isSignedOut, setIsSignedOut] = useState(false);
  const [visit, setVisit] = useState(0);
  const [pageOwner, setPageOwner] = useState(0);
  const owner = useRef<string | null>(null);

  const call = useCallback<typeof callApi>(async (method, path, body) => {
    const result = await callApi(method, path, body);
    if (!result.ok && result.error === 'signed-out') setIsSignedOut(true);
    return result as never;
  }, []);
  const belongsTo = useCallback((email: string | null) => {
    owner.current = email;
  }, []);
  const session = useMemo<Session>(() => ({ call, visit, belongsTo }), [call, visit, belongsTo]);

  const comeBack = (again: Person, email: string) => {
    const isSomebodyElse = owner.current !== null && owner.current !== email;
    if (isSomebodyElse) setPageOwner((count) => count + 1);
    setIsSignedOut(false);
    setVisit((count) => count + 1);
    onSignedInAgain(again);
  };
  const stayOut = () => setIsSignedOut(false);
  return { session, isSignedOut, pageOwner, comeBack, stayOut };
}

/** Every page behind the sign-in. If the session ends, the page stays and the form comes over it. */
export function SignedIn(props: Props) {
  const { person, route, tapped, onGreeted, onSignedInAgain, onSignedOut } = props;
  const isOwner = person.role === 'owner';
  const { session, isSignedOut, pageOwner, comeBack, stayOut } = useVisits(onSignedInAgain);

  const page = () => {
    if (route === 'me') return <MyCharacterPage onSignedOut={onSignedOut} />;
    if (route === 'friends' && isOwner) return <FriendsPage />;
    return <VillaPage {...{ tapped, onGreeted, isOwner }} />;
  };

  return (
    <SessionContext value={session}>
      <Suspense key={pageOwner} fallback={<p className="plank notice">Opening the gate...</p>}>
        {page()}
      </Suspense>
      {isSignedOut && (
        <Dialog label="Sign in again" onClose={stayOut}>
          <div className="inside">
            <SignInForm onSignedIn={comeBack}>
              <h2>You were signed out</h2>
              <p>Sign in again to carry on. Everything on the page is still there.</p>
            </SignInForm>
          </div>
        </Dialog>
      )}
    </SessionContext>
  );
}
