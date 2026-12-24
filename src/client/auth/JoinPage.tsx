import { useEffect, useState, type SubmitEvent } from 'react';
import type { Person } from '../../shared/schemas.ts';
import { callApi, type Result } from '../api.ts';
import { FormEnd } from './FormEnd.tsx';
import { messageFor } from './messages.ts';
import { newPasswordProblem, PasswordFields } from './PasswordFields.tsx';
import { useSignIn } from './useSignIn.ts';

type Invited = { name: string; email: string };
type Props = { token: string; onSignedIn: (person: Person) => void };

/** Friends tap their old link again to open the app, so also find out who is signed in here. */
async function openInvitation(token: string) {
  const invitation = await callApi<Invited>('POST', '/links/look', { token });
  if (invitation.ok) return { invitation, person: null };
  const session = await callApi<{ person: Person | null }>('GET', '/session');
  return { invitation, person: session.ok ? session.data.person : null };
}

export function JoinPage({ token, onSignedIn }: Props) {
  const [invited, setInvited] = useState<Result<Invited> | null>(null);
  const [signedIn, setSignedIn] = useState<Person | null>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    void openInvitation(token).then(({ person, invitation }) => {
      if (!isCurrent) return;
      setSignedIn(person);
      setInvited(invitation);
    });
    return () => {
      isCurrent = false;
    };
  }, [token]);

  if (!invited) return <p>Finding your invitation...</p>;
  if (signedIn) {
    return (
      <AlreadyIn
        person={signedIn}
        onOpen={() => onSignedIn(signedIn)}
        onSignedOut={() => setSignedIn(null)}
      />
    );
  }
  if (!invited.ok) return <BadLink error={invited.error} />;
  if (isConfirmed) return <PickPassword token={token} {...invited.data} onSignedIn={onSignedIn} />;
  return (
    <>
      <h1>Is that you, {invited.data.name}?</h1>
      <button type="button" className="main" onClick={() => setIsConfirmed(true)}>
        That's me
      </button>
    </>
  );
}

type AlreadyInProps = { person: Person; onOpen: () => void; onSignedOut: () => void };

/** Says who is signed in, because the link may have been used by somebody else on this device. */
function AlreadyIn({ person, onOpen, onSignedOut }: AlreadyInProps) {
  const [problem, setProblem] = useState<string | null>(null);

  const signOut = async () => {
    const result = await callApi('DELETE', '/session');
    if (result.ok) onSignedOut();
    else setProblem(messageFor(result.error));
  };

  return (
    <>
      <h1>You're in as {person.name}</h1>
      <p>This link was used before, and this device is already signed in.</p>
      <p role="alert" className="problem">
        {problem}
      </p>
      <button type="button" className="main" onClick={onOpen}>
        Open ClipBox
      </button>
      <p className="hint">Not {person.name}, or never picked a password?</p>
      <button type="button" onClick={() => void signOut()}>
        That's not me
      </button>
    </>
  );
}

function BadLink({ error }: { error: Parameters<typeof messageFor>[0] }) {
  const isWornOut = error === 'link-expired' || error === 'bad-request';
  return (
    <>
      <h1>Hmm</h1>
      <p role="alert">{messageFor(isWornOut ? 'link-expired' : error)}</p>
      {isWornOut ? (
        <a href="/">Already picked a password? Sign in</a>
      ) : (
        <button type="button" className="main" onClick={() => window.location.reload()}>
          Try again
        </button>
      )}
    </>
  );
}

function PickPassword({ token, name, email, onSignedIn }: Invited & Props) {
  const [value, setValue] = useState({ password: '', repeated: '' });
  const { isBusy, problem, setProblem, signIn } = useSignIn(onSignedIn);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const wrong = newPasswordProblem(value);
    if (wrong) return setProblem(wrong);
    void signIn({ path: '/links/use', proof: { token }, email, password: value.password });
  };

  return (
    <form onSubmit={submit} noValidate>
      <h1>Pick a password</h1>
      <p>Hello, {name}! You'll sign in with this email and the password you pick.</p>
      <label>
        Email
        <input type="email" autoComplete="username" value={email} readOnly />
      </label>
      <PasswordFields value={value} onChange={setValue} />
      <FormEnd isBusy={isBusy} problem={problem} />
    </form>
  );
}
