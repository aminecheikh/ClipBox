import { createContext, useContext } from 'react';
import { callApi } from './api.ts';

export type Session = {
  /** Like callApi. If the session is over, it also asks the person to sign in again. */
  call: typeof callApi;
  /** Changes when somebody signs in again, so pages can ask once more what they did not get. */
  visit: number;
  /** Whose text is on the page. If somebody else signs in over it, they get a fresh page. */
  belongsTo: (email: string | null) => void;
};

export const SessionContext = createContext<Session>({
  call: callApi,
  visit: 0,
  belongsTo: () => {},
});

export const useSession = (): Session => useContext(SessionContext);
