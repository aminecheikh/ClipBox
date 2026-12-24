import { useState, type SubmitEvent } from 'react';
import { deriveKey } from '../../shared/key.ts';
import type { Failure } from '../api.ts';
import { messageFor } from '../auth/messages.ts';
import { newPasswordProblem, PasswordFields } from '../auth/PasswordFields.tsx';
import { Dialog } from '../Dialog.tsx';
import { useSession } from '../session.ts';

type Props = { email: string; onDone: () => void; onClose: () => void };

const explain = (failure: Failure): string =>
  failure.error === 'wrong-sign-in'
    ? "That's not your password now. Check it and try again."
    : messageFor(failure.error, failure);

function usePasswordChange({ email, onDone }: Pick<Props, 'email' | 'onDone'>) {
  const { call } = useSession();
  const [current, setCurrent] = useState('');
  const [value, setValue] = useState({ password: '', repeated: '' });
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const change = async () => {
    const [key, newKey] = await Promise.all([
      deriveKey(current, email),
      deriveKey(value.password, email),
    ]);
    return call('POST', '/me/password', { key, newKey });
  };
  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    const wrong = current ? newPasswordProblem(value) : 'Type the password you have now first.';
    setProblem(wrong);
    if (wrong) return;
    setIsBusy(true);
    const result = await change().catch((): Failure => ({ ok: false, error: 'server' }));
    setIsBusy(false);
    if (result.ok) onDone();
    else setProblem(explain(result));
  };

  return { current, setCurrent, value, setValue, isBusy, problem, submit };
}

export function ChangePassword({ email, onDone, onClose }: Props) {
  const { current, setCurrent, value, setValue, ...form } = usePasswordChange({ email, onDone });

  return (
    <Dialog label="Change my password" onClose={onClose}>
      <form className="inside" onSubmit={(event) => void form.submit(event)} noValidate>
        <h2>Change my password</h2>
        {/* Tells password managers which entry to update. */}
        <input
          className="unseen"
          type="text"
          autoComplete="username"
          tabIndex={-1}
          aria-hidden="true"
          value={email}
          readOnly
        />
        <label>
          Your password now
          <input
            data-first
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
          />
        </label>
        <PasswordFields label="New password" value={value} onChange={setValue} />
        <p role="alert" className="problem">
          {form.problem}
        </p>
        <div className="row">
          <button type="submit" className="main" disabled={form.isBusy}>
            Change it
          </button>
          <button type="button" onClick={onClose}>
            Keep the old one
          </button>
        </div>
      </form>
    </Dialog>
  );
}
