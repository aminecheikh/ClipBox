import { useState, type SubmitEvent } from 'react';
import type { Friend, GivenAccount, KnownFriend } from '../../shared/schemas.ts';
import { useSession } from '../session.ts';
import { Confirm } from './Confirm.tsx';
import type { Task } from './FriendWindow.tsx';
import { useSend } from './useSend.ts';

type Props = { friend: Friend; onNext: (task: Task) => void; onClose: () => void };

/** Gives a character to an email. Somebody new gets a link, and an account that exists may move. */
export function InviteForm({ friend, onNext, onClose }: Props) {
  const { id, name } = friend;
  const { call } = useSession();
  const { isBusy, problem, send } = useSend();
  const [email, setEmail] = useState('');
  const [known, setKnown] = useState<KnownFriend | null>(null);

  const give = (from?: string) =>
    call<GivenAccount>('POST', `/friends/${id}/account`, { email, from });
  const goOn = (given: GivenAccount) => {
    if ('known' in given) return setKnown(given.known);
    onNext(given.token ? { kind: 'link', token: given.token } : { kind: 'moved' });
  };
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    void send(give, goOn);
  };

  if (known) {
    return (
      <Confirm action="Move" request={() => give(known.id)} onDone={goOn} onClose={onClose}>
        <MoveQuestion {...{ email, name, known }} />
      </Confirm>
    );
  }
  return (
    <form onSubmit={submit} noValidate>
      <h2>
        Invite <bdi>{name}</bdi>
      </h2>
      <label>
        Email
        <input
          data-first
          type="email"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>
      <p className="hint">You get a link to send. This page sends no emails.</p>
      <p role="alert" className="problem">
        {problem}
      </p>
      <div className="row">
        <button type="submit" className="main" disabled={isBusy}>
          Make a link
        </button>
        <button type="button" onClick={onClose}>
          Not now
        </button>
      </div>
    </form>
  );
}

type QuestionProps = { email: string; name: string; known: KnownFriend };

/** Says what a move costs, because a character without a look of its own is deleted by it. */
function MoveQuestion({ email, name, known }: QuestionProps) {
  const { name: oldName, lines, hasOwnLook } = known;
  return (
    <>
      <h2>
        Move them to <bdi>{name}</bdi>?
      </h2>
      <p>
        <bdi>{email}</bdi> is <bdi>{oldName}</bdi> now.{' '}
        {hasOwnLook ? (
          <>
            After the move, <bdi>{oldName}</bdi> waits in the villa for somebody new.
          </>
        ) : (
          <>
            After the move, <bdi>{oldName}</bdi> is gone for good.
          </>
        )}
      </p>
      {!hasOwnLook && lines.length > 0 && (
        <>
          <p>These lines go too, so copy them if they should stay:</p>
          <p className="lines" dir="auto">
            {lines.join('\n')}
          </p>
        </>
      )}
    </>
  );
}
