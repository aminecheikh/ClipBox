import { useState } from 'react';
import type { Friend } from '../../shared/schemas.ts';
import { messageFor } from '../auth/messages.ts';
import { PageHeading } from '../PageHeading.tsx';
import { goTo } from '../route.ts';
import { useLoad } from '../useLoad.ts';
import { AddSomeone } from './AddSomeone.tsx';
import { FriendRow } from './FriendRow.tsx';
import './people.css';

/** For the owner: who has an account, and everything to do with links. */
export default function FriendsPage() {
  const { result, reload } = useLoad<{ friends: Friend[] }>('/friends');
  const [isAdding, setIsAdding] = useState(false);
  const [note, setNote] = useState('');
  const [deletions, setDeletions] = useState(0);

  const add = (name: string) => {
    setIsAdding(false);
    setNote(`${name} is in the villa now.`);
    reload();
  };
  const forget = () => {
    setNote('');
    // A new heading takes the focus, because the row with the button is gone.
    setDeletions((count) => count + 1);
    reload();
  };

  return (
    <main className="box friends">
      <button type="button" className="quiet back" onClick={() => goTo('villa')}>
        Back to the villa
      </button>
      <PageHeading key={deletions}>Friends</PageHeading>
      <p>Give everybody their character. They get a link and pick their own password.</p>
      <button type="button" onClick={() => setIsAdding(true)}>
        Add someone new
      </button>
      <p role="status" className="note">
        {note}
      </p>
      {!result && <p>One moment...</p>}
      {result && !result.ok && (
        <>
          <p role="alert">{messageFor(result.error)}</p>
          <button type="button" className="main" onClick={reload}>
            Try again
          </button>
        </>
      )}
      {result?.ok && (
        <ul>
          {result.data.friends.map((friend) => (
            <FriendRow key={friend.id} friend={friend} onChanged={reload} onDeleted={forget} />
          ))}
        </ul>
      )}
      {isAdding && <AddSomeone onAdded={add} onClose={() => setIsAdding(false)} />}
    </main>
  );
}
