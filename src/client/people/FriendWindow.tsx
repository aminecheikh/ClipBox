import type { Result } from '../api.ts';
import type { Profile } from '../../shared/profile.ts';
import type { Friend } from '../../shared/schemas.ts';
import { useSession } from '../session.ts';
import { CharacterForm } from './CharacterForm.tsx';
import { Confirm } from './Confirm.tsx';
import { InviteForm } from './InviteForm.tsx';
import { NewLink } from './NewLink.tsx';

export type Task =
  { kind: 'invite' | 'edit' | 'remove' | 'delete' } | { kind: 'link'; token: string };

type Props = { friend: Friend; task: Task; onDone: () => void; onClose: () => void };

/** What is in the window for each button of a friend. */
export function FriendWindow({ friend, task, onDone, onClose }: Props) {
  const { id, name } = friend;
  const { call } = useSession();

  switch (task.kind) {
    case 'link':
      return <NewLink name={name} token={task.token} onClose={onDone} />;
    case 'invite':
      return <InviteForm {...{ friend, onDone, onClose }} />;
    case 'edit':
      return <EditFriend {...{ friend, onDone, onClose }} />;
    case 'remove':
      return (
        <Confirm
          action="Remove"
          request={() => call('DELETE', `/friends/${id}/account`)}
          {...{ onDone, onClose }}
        >
          <h2>
            Remove <bdi>{name}</bdi>'s account?
          </h2>
          <p>They can't sign in any more. The character stays.</p>
        </Confirm>
      );
    case 'delete':
      return (
        <Confirm
          action="Delete"
          request={() => call('DELETE', `/friends/${id}`)}
          {...{ onDone, onClose }}
        >
          <h2>
            Delete <bdi>{name}</bdi>?
          </h2>
          <p>The character and its lines are gone for good.</p>
        </Confirm>
      );
  }
}

function EditFriend({ friend, onDone, onClose }: Omit<Props, 'task'>) {
  const { call } = useSession();
  const save = async (profile: Profile): Promise<Result<unknown>> => {
    const result = await call('PATCH', `/friends/${friend.id}`, profile);
    if (result.ok) onDone();
    return result;
  };
  return (
    <>
      <div className="title">
        <h2>
          Edit <bdi>{friend.name}</bdi>
        </h2>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
      <CharacterForm person={friend} linesLabel="Lines, one on each line" onSave={save} />
    </>
  );
}
