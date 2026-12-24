import { useSyncExternalStore } from 'react';

export type Route = 'villa' | 'join' | 'me' | 'friends';

const PATHS: Readonly<Record<Route, string>> = {
  villa: '/',
  join: '/join',
  me: '/me',
  friends: '/friends',
};
const ROUTES = Object.keys(PATHS) as Route[];
/** The browser only tells about its back and forward buttons, so our own changes need an event. */
const CHANGED = 'clipbox-route';
const EVENTS = ['popstate', 'hashchange', CHANGED] as const;

/** Every address that means nothing opens the villa. */
export function routeOf(path: string): Route {
  const tidy = path.replace(/(.)\/$/, '$1');
  return ROUTES.find((route) => PATHS[route] === tidy) ?? 'villa';
}

export const readRoute = (): Route => routeOf(window.location.pathname);

export function onRouteChange(notify: () => void): () => void {
  EVENTS.forEach((name) => window.addEventListener(name, notify));
  return () => EVENTS.forEach((name) => window.removeEventListener(name, notify));
}

export function goTo(route: Route): void {
  const current = readRoute();
  if (route === current) return;
  // A used invitation is no place to come back to.
  if (current === 'join') window.history.replaceState(null, '', PATHS[route]);
  else window.history.pushState(null, '', PATHS[route]);
  window.dispatchEvent(new Event(CHANGED));
}

export const useRoute = (): [Route, (to: Route) => void] => [
  useSyncExternalStore(onRouteChange, readRoute),
  goTo,
];
