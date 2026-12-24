import { useEffect, useState, type SubmitEvent } from 'react';
import type { Look } from '../../shared/look.ts';
import type { Invited, LinkAnswer, Person } from '../../shared/schemas.ts';
import { callApi, type Result } from '../api.ts';
import { PageHeading } from '../PageHeading.tsx';
import { Portrait } from '../people/Portrait.tsx';
import { FindYourself } from './FindYourself.tsx';
import { FormEnd } from './FormEnd.tsx';
import { messageFor } from './messages.ts';
import { newPasswordProblem, PasswordFields } from './PasswordFields.tsx';
import { useSignIn } from './useSignIn.ts';

/** `found` is the character they came in as, unless they were signed in already. */
type Props = { token: string; onSignedIn: (person: Person, found: Look | null) => void };

/** Friends tap their old link again to open the app, so also find out who is signed in here. */
async function openInvitation(token: string) {
  const invitation = await callApi<LinkAnswer>('POST', '/links/look', { token });
  const isWornOut = !invitation.ok && invitation.error === 'link-expired';
  if (!isWornOut) return { invitation, person: null };
  const session = await callApi<{ person: Person | null }>('GET', '/session');
  return { invitation, person: session.ok ? session.data.person : null };
}

export function JoinPage({ token, onSignedIn }: Props) {
  const [invitation, setInvitation] = useState<Result<LinkAnswer> | null>(null);
  const [signedIn, setSignedIn] = useState<Person | null>(null);
  const [confirmed, setConfirmed] = useState<Invited | null>(null);

  useEffect(() => {
    let isCurrent = true;
    void openInvitation(token).then((opened) => {
      if (!isCurrent) return;
      setSignedIn(opened.person);
      setInvitation(opened.invitation);
    });
    return () => {
      isCurrent = false;
    };
  }, [token]);

  if (!invitation) return <p className="plank notice">Finding your invitation...</p>;
  if (signedIn) {
    return (
      <AlreadyIn
        person={signedIn}
        onOpen={() => onSignedIn(signedIn, null)}
        onSignedOut={() => setSignedIn(null)}
      />
    );
  }
  if (!invitation.ok) return <BadLink error={invitation.error} />;
  if (confirmed) {
    const enter = (person: Person) => onSignedIn(person, confirmed.look);
    return <PickPassword token={token} invited={confirmed} onSignedIn={enter} />;
  }
  const answer = invitation.data;
  return 'crew' in answer ? (
    <FindYourself token={token} crew={answer.crew} onFound={setConfirmed} />
  ) : (
    <IsThatYou invited={answer.invited} onYes={() => setConfirmed(answer.invited)} />
  );
}

/** For a character without a look of its own. Nobody could find that one in the crowd. */
function IsThatYou({ invited, onYes }: { invited: Invited; onYes: () => void }) {
  const [isSomebodyElse, setIsSomebodyElse] = useState(false);
  const { name, look } = invited;

  if (isSomebodyElse) {
    return (
      <main className="box">
        <PageHeading>Oh, sorry!</PageHeading>
        <p role="alert">{messageFor('not-you')}</p>
        <button type="button" onClick={() => setIsSomebodyElse(false)}>
          Oh wait, it is me
        </button>
      </main>
    );
  }
  return (
    <main className="box">
      <div className="who">
        <Portrait look={look} label={name} />
        <PageHeading>
          Is that you, <bdi>{name}</bdi>?
        </PageHeading>
      </div>
      <div className="row">
        <button type="button" className="main" onClick={onYes}>
          That's me
        </button>
        <button type="button" onClick={() => setIsSomebodyElse(true)}>
          That's not me
        </button>
      </div>
    </main>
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
    <main className="box">
      <PageHeading>
        You're in as <bdi>{person.name}</bdi>
      </PageHeading>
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
    </main>
  );
}

function BadLink({ error }: { error: Parameters<typeof messageFor>[0] }) {
  const isWornOut = error === 'link-expired' || error === 'bad-request';
  return (
    <main className="box">
      <PageHeading>Hmm</PageHeading>
      <p role="alert">{messageFor(isWornOut ? 'link-expired' : error)}</p>
      {isWornOut ? (
        <a href="/">Already picked a password? Sign in</a>
      ) : (
        <button type="button" className="main" onClick={() => window.location.reload()}>
          Try again
        </button>
      )}
    </main>
  );
}

type PickPasswordProps = {
  token: string;
  invited: Invited;
  onSignedIn: (person: Person) => void;
};

function PickPassword({ token, invited, onSignedIn }: PickPasswordProps) {
  const { characterId, name, email, look } = invited;
  const [value, setValue] = useState({ password: '', repeated: '' });
  const { isBusy, problem, setProblem, signIn } = useSignIn(onSignedIn);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const wrong = newPasswordProblem(value);
    if (wrong) return setProblem(wrong);
    const proof = { token, characterId };
    void signIn({ path: '/links/use', proof, email, password: value.password });
  };

  return (
    <main className="box">
      <form onSubmit={submit} noValidate>
        <div className="who">
          <Portrait look={look} label="" />
          <PageHeading>There you are!</PageHeading>
        </div>
        <p>
          Hello, <bdi>{name}</bdi>! Pick a password. You'll sign in with it and this email.
        </p>
        <label>
          Email
          <input type="email" autoComplete="username" value={email} readOnly />
        </label>
        <PasswordFields value={value} onChange={setValue} />
        <FormEnd isBusy={isBusy} problem={problem} />
      </form>
    </main>
  );
}
