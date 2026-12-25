import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

function onChange(notify: () => void) {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

export const useReducedMotion = (): boolean =>
  useSyncExternalStore(onChange, () => window.matchMedia(QUERY).matches);
