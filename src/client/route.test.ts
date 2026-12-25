import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { goTo, onRouteChange, readRoute, routeOf } from './route.ts';

const history = { pushState: vi.fn(), replaceState: vi.fn() };
const browserAt = (pathname: string) =>
  vi.stubGlobal('window', Object.assign(new EventTarget(), { location: { pathname }, history }));

beforeEach(() => browserAt('/'));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test.each([
  ['/', 'villa'],
  ['/join', 'join'],
  ['/me', 'me'],
  ['/me/', 'me'],
  ['/friends', 'friends'],
  ['/nowhere', 'villa'],
  ['/friends/7', 'villa'],
  ['', 'villa'],
])('test_routeOf_when_path_is_%s_is_%s', (path, route) => expect(routeOf(path)).toBe(route));

test('test_goTo_when_page_changes_adds_it_to_the_history_and_tells', () => {
  const notify = vi.fn();
  const stop = onRouteChange(notify);
  goTo('me');
  expect(history.pushState).toHaveBeenCalledWith(null, '', '/me');
  expect(notify).toHaveBeenCalledTimes(1);
  stop();
  goTo('friends');
  expect(notify).toHaveBeenCalledTimes(1);
});

test('test_goTo_when_leaving_an_invitation_does_not_keep_it_in_the_history', () => {
  browserAt('/join');
  goTo('villa');
  expect(history.replaceState).toHaveBeenCalledWith(null, '', '/');
  expect(history.pushState).not.toHaveBeenCalled();
});

test('test_goTo_when_already_there_changes_nothing', () => {
  goTo('villa');
  expect(history.pushState).not.toHaveBeenCalled();
});

test('test_onRouteChange_when_the_back_button_is_used_tells', () => {
  const notify = vi.fn();
  onRouteChange(notify);
  window.dispatchEvent(new Event('popstate'));
  expect(notify).toHaveBeenCalledTimes(1);
  expect(readRoute()).toBe('villa');
});
