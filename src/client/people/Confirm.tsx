import { useEffect, useRef, type ReactNode } from 'react';
import type { Result } from '../api.ts';
import { useSend } from './useSend.ts';

type Props<T> = {
  /** The word on the button that does it. */
  action: string;
  request: () => Promise<Result<T>>;
  onDone: (data: T) => void;
  onClose: () => void;
  children: ReactNode;
};

/** Asks before something that cannot be taken back. */
export function Confirm<T>({ action, request, onDone, onClose, children }: Props<T>) {
  const { isBusy, problem, send } = useSend();
  const keep = useRef<HTMLButtonElement>(null);
  // It may follow a form in the same window, whose focused button is gone.
  useEffect(() => keep.current?.focus(), []);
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
        <button ref={keep} type="button" data-first className="main" onClick={onClose}>
          Keep
        </button>
      </div>
    </>
  );
}
