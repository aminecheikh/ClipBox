import { useEffect, useRef, useState } from 'react';
import type { Friend } from '../../shared/schemas.ts';
import { Dialog } from '../Dialog.tsx';
import { useSession } from '../session.ts';
import { FriendWindow, type Task } from './FriendWindow.tsx';
import { Portrait } from './Portrait.tsx';
import { useSend } from './useSend.ts';

type Props = { friend: Friend; onChanged: () => void; onDeleted: () => void };
type State = NonNullable<Friend['account']>['state'];

const STATES: Readonly<Record<State, string>> = {
  joined: 'Joined',
  'link-open': 'Has an open link',
  'no-link': 'Needs a new link',
};

export function FriendRow({ friend, onChanged, onDeleted }: Props) {
  const { id, name, look, account } = friend;
  const { call } = useSession();
  const { problem, send } = useSend();
  const [task, setTask] = useState<Task | null>(null);
  const [changes, setChanges] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  // The button that was pressed may be gone after a change, so the focus goes to the name.
  useEffect(() => {
    if (changes > 0) heading.current?.focus();
  }, [changes]);

  const finish = () => {
    setTask(null);
    if (task?.kind === 'delete') return onDeleted();
    // The edit button stays where it is.
    if (task?.kind !== 'edit') setChanges((count) => count + 1);
    onChanged();
  };
  /** Loads the list again, because an answer that got lost may have changed something. */
  const close = () => {
    setTask(null);
    onChanged();
  };
  const isOver = task?.kind === 'link' || task?.kind === 'moved';
  const renew = () =>
    send(
      () => call<{ token: string }>('POST', `/friends/${id}/link`),
      ({ token }) => setTask({ kind: 'link', token }),
    );

  return (
    <li>
      <Portrait look={look} label="" />
      <div className="about">
        <h2 ref={heading} tabIndex={-1}>
          <bdi>{name}</bdi>
        </h2>
        <p>{account ? STATES[account.state] : 'No account yet'}</p>
        {account && <p className="hint">{account.email}</p>}
      </div>
      <Tasks friend={friend} onPick={setTask} onRenew={() => void renew()} />
      <p role="alert" className="problem">
        {problem}
      </p>
      {task && (
        <Dialog label={name} onClose={isOver ? finish : close}>
          <div className="inside">
            <FriendWindow {...{ friend, task }} onNext={setTask} onDone={finish} onClose={close} />
          </div>
        </Dialog>
      )}
    </li>
  );
}

type TasksProps = { friend: Friend; onPick: (task: Task) => void; onRenew: () => void };

function Tasks({ friend: { name, account }, onPick, onRenew }: TasksProps) {
  const isOwner = account?.role === 'owner';
  const pick = (kind: Exclude<Task['kind'], 'link' | 'moved'>) => () => onPick({ kind });
  return (
    <div className="row">
      {!account && (
        <button
          type="button"
          className="main"
          aria-label={`Invite ${name}`}
          onClick={pick('invite')}
        >
          Invite
        </button>
      )}
      {account && !isOwner && (
        <button type="button" aria-label={`New link for ${name}`} onClick={onRenew}>
          New link
        </button>
      )}
      <button type="button" aria-label={`Edit ${name}`} onClick={pick('edit')}>
        Edit
      </button>
      {!account && (
        <button type="button" aria-label={`Delete ${name}`} onClick={pick('delete')}>
          Delete
        </button>
      )}
      {account && !isOwner && (
        <button type="button" aria-label={`Remove account of ${name}`} onClick={pick('remove')}>
          Remove account
        </button>
      )}
    </div>
  );
}
