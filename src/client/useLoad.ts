import { useCallback, useEffect, useState } from 'react';
import { keepGood, type Result } from './api.ts';
import { useSession } from './session.ts';

/** Null while loading. What was loaded once stays when a later try fails. */
export function useLoad<T>(path: string): { result: Result<T> | null; reload: () => void } {
  const { call, visit } = useSession();
  const [result, setResult] = useState<Result<T> | null>(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    void call<T>('GET', path).then((next) => {
      if (isCurrent) setResult((known) => keepGood(known, next));
    });
    return () => {
      isCurrent = false;
    };
  }, [call, path, visit, tries]);

  const reload = useCallback(() => {
    setResult((known) => keepGood(known, null));
    setTries((count) => count + 1);
  }, []);
  return { result, reload };
}
