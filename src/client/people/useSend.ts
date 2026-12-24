import { useState } from 'react';
import type { Result } from '../api.ts';
import { messageFor } from '../auth/messages.ts';

/** Sends something once at a time and says what went wrong. */
export function useSend() {
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const send = async <T>(request: () => Promise<Result<T>>, onDone: (data: T) => void) => {
    if (isBusy) return;
    setIsBusy(true);
    setProblem(null);
    const result = await request();
    setIsBusy(false);
    if (result.ok) onDone(result.data);
    else setProblem(messageFor(result.error, result));
  };
  return { isBusy, problem, setProblem, send };
}
