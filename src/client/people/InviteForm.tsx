import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import type { Friend } from '../../shared/schemas.ts';
import { useSession } from '../session.ts';
import { NewLink } from './NewLink.tsx';
import { useSend } from './useSend.ts';

type Given = { token: string | null };
type Props = { friend: Friend; onDone: () => void; onClose: () => void };

/** Gives a character to an email. Somebody new gets a link, and an account that exists moves here. */
export function InviteForm({ friend, onDone, onClose }: Props) {
  const { id, name } = friend;
  const { call } = useSession();
  const { isBusy, problem, send } = useSend();
  const [email, setEmail] = useState('');
  const [given, setGiven] = useState<Given | null>(null);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    void send(() => call<Given>('POST', `/friends/${id}/account`, { email }), setGiven);
  };

  if (given?.token) return <NewLink name={name} token={given.token} onClose={onDone} />;
  if (given) return <Moved name={name} onDone={onDone} />;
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

function Moved({ name, onDone }: { name: string; onDone: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus(), []);
  return (
    <>
      <h2>That was easy</h2>
      <p role="status">
        Done. <bdi>{name}</bdi> is their character now.
      </p>
      <button ref={button} type="button" className="main" onClick={onDone}>
        Done
      </button>
    </>
  );
}
