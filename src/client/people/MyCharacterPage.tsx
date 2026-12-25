import { useEffect, useState } from 'react';
import type { Me } from '../../shared/schemas.ts';
import { messageFor } from '../auth/messages.ts';
import { PageHeading } from '../PageHeading.tsx';
import { goTo } from '../route.ts';
import { useSession } from '../session.ts';
import { useLoad } from '../useLoad.ts';
import { ChangePassword } from './ChangePassword.tsx';
import { CharacterForm } from './CharacterForm.tsx';
import './people.css';
import { Portrait } from './Portrait.tsx';

export default function MyCharacterPage({ onSignedOut }: { onSignedOut: () => void }) {
  const { belongsTo } = useSession();
  const { result, reload } = useLoad<Me>('/me');
  const me = result?.ok ? result.data : null;
  const email = me?.email;

  // If somebody else signs in over this page, they do not get this text.
  useEffect(() => belongsTo(email ?? null), [belongsTo, email]);

  return (
    <main className="box">
      <button type="button" className="quiet back" onClick={() => goTo('villa')}>
        Back to the villa
      </button>
      <div className="who">
        {me && <Portrait look={me.look} label="" />}
        <PageHeading>My character</PageHeading>
      </div>
      {!result && <p>One moment...</p>}
      {result && !result.ok && (
        <>
          <p role="alert">{messageFor(result.error)}</p>
          <button type="button" className="main" onClick={reload}>
            Try again
          </button>
        </>
      )}
      {me && (
        <>
          <ProfileForm me={me} />
          <Account email={me.email} onSignedOut={onSignedOut} />
        </>
      )}
    </main>
  );
}

/** Always saves to the character it was opened for, even if this account has another one by now. */
function ProfileForm({ me }: { me: Me }) {
  const { call } = useSession();
  const [id] = useState(me.id);
  return (
    <CharacterForm person={me} onSave={(profile) => call('PATCH', '/me', { id, ...profile })} />
  );
}

function Account({ email, onSignedOut }: { email: string; onSignedOut: () => void }) {
  const { call } = useSession();
  const [isChanging, setIsChanging] = useState(false);
  const [isChanged, setIsChanged] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const signOut = async () => {
    const result = await call('DELETE', '/session');
    if (result.ok) onSignedOut();
    else setProblem(messageFor(result.error));
  };
  const open = () => {
    setIsChanged(false);
    setIsChanging(true);
  };

  return (
    <section className="account" aria-label="My account">
      <p className="hint">
        You sign in as <bdi>{email}</bdi>.
      </p>
      <div className="row">
        <button type="button" onClick={open}>
          Change my password
        </button>
        <button type="button" onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
      <p aria-live="polite">{isChanged && 'Done. Your other devices are signed out.'}</p>
      <p role="alert" className="problem">
        {problem}
      </p>
      {isChanging && (
        <ChangePassword
          email={email}
          onClose={() => setIsChanging(false)}
          onDone={() => {
            setIsChanging(false);
            setIsChanged(true);
          }}
        />
      )}
    </section>
  );
}
