import type { ReactNode } from 'react';
import type { Result } from '../api.ts';
import { useSend } from './useSend.ts';

type Props = {
  /** The word on the button that does it. */
  action: string;
  request: () => Promise<Result<unknown>>;
  onDone: () => void;
  onClose: () => void;
  children: ReactNode;
};

/** Asks before something that cannot be taken back. */
export function Confirm({ action, request, onDone, onClose, children }: Props) {
  const { isBusy, problem, send } = useSend();
  return (
    <>
      {children}
      <p role="alert" className="problem">
        {problem}
      </p>
      <div className="row">
        <button type="button" disabled={isBusy} onClick={() => void send(request, onDone)}>
          {action}
        </button>
        <button type="button" data-first className="main" onClick={onClose}>
          Keep
        </button>
      </div>
    </>
  );
}
