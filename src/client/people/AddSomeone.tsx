import { useState, type SubmitEvent } from 'react';
import { Dialog } from '../Dialog.tsx';
import { useSession } from '../session.ts';
import { profileProblem, toProfile } from './profile-text.ts';
import { useSend } from './useSend.ts';

type Props = { onAdded: (name: string) => void; onClose: () => void };

export function AddSomeone({ onAdded, onClose }: Props) {
  const { call } = useSession();
  const { isBusy, problem, setProblem, send } = useSend();
  const [typed, setTyped] = useState('');

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const draft = { name: typed, text: '' };
    const wrong = profileProblem(draft);
    setProblem(wrong);
    if (wrong) return;
    const { name } = toProfile(draft);
    void send(
      () => call('POST', '/friends', { name }),
      () => onAdded(name),
    );
  };

  return (
    <Dialog label="Add someone new" onClose={onClose}>
      <form className="inside" onSubmit={submit} noValidate>
        <h2>Add someone new</h2>
        <label>
          Name or nickname
          <input
            data-first
            dir="auto"
            autoComplete="off"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        </label>
        <p role="alert" className="problem">
          {problem}
        </p>
        <div className="row">
          <button type="submit" className="main" disabled={isBusy}>
            Add
          </button>
          <button type="button" onClick={onClose}>
            Not now
          </button>
        </div>
      </form>
    </Dialog>
  );
}
