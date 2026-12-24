import { useEffect, useState, type SubmitEvent } from 'react';
import type { Person } from '../../shared/schemas.ts';
import { callApi, type Result } from '../api.ts';
import { FormEnd } from './FormEnd.tsx';
import { messageFor } from './messages.ts';
import { newPasswordProblem, PasswordFields } from './PasswordFields.tsx';
import { useSignIn } from './useSignIn.ts';

type Invited = { name: string; email: string };
type Props = { token: string; onSignedIn: (person: Person) => void };

export function JoinPage({ token, onSignedIn }: Props) {
  const [invited, setInvited] = useState<Result<Invited> | null>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    void callApi<Invited>('POST', '/links/look', { token }).then((result) => {
      if (isCurrent) setInvited(result);
    });
    return () => {
      isCurrent = false;
    };
  }, [token]);

  if (!invited) return <p>Finding your invitation...</p>;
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

function BadLink({ error }: { error: Parameters<typeof messageFor>[0] }) {
  const isWornOut = error === 'link-expired' || error === 'bad-request';
  return (
    <>
      <h1>Hmm</h1>
      <p role="alert">{messageFor(isWornOut ? 'link-expired' : error)}</p>
      {isWornOut ? (
        <a href="/">Go to sign in</a>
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
