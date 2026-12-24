import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createClock } from './clock.ts';

const FRAME_MS = 1000 / 60;
let frames: Map<number, FrameRequestCallback>;
let now: number;
let page: EventTarget & { hidden: boolean };

/** Shows 60 pictures a second, as a real screen does. */
function pass(seconds: number) {
  for (let i = 0; i < Math.round(seconds * 60); i += 1) {
    now += FRAME_MS;
    const due = [...frames.values()];
    frames.clear();
    due.forEach((frame) => frame(now));
  }
}
const setHidden = (hidden: boolean) => {
  page.hidden = hidden;
  page.dispatchEvent(new Event('visibilitychange'));
};

beforeEach(() => {
  frames = new Map();
  now = 5_000;
  page = Object.assign(new EventTarget(), { hidden: false });
  let id = 0;
  vi.stubGlobal('document', page);
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => {
    id += 1;
    frames.set(id, frame);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (gone: number) => frames.delete(gone));
});
afterEach(() => vi.unstubAllGlobals());

test('test_clock_when_running_draws_at_once_and_at_most_12_times_a_second', () => {
  const tick = vi.fn();
  createClock().start(tick, 12);
  expect(tick).toHaveBeenCalledExactlyOnceWith(0);
  pass(10);
  expect(tick.mock.calls.length).toBeGreaterThan(100);
  expect(tick.mock.calls.length).toBeLessThanOrEqual(121);
  expect(tick.mock.lastCall?.[0]).toBeCloseTo(10, 0);
});

test('test_clock_when_tab_is_hidden_stops_and_goes_on_from_there', () => {
  const tick = vi.fn<(seconds: number) => void>();
  createClock().start(tick, 12);
  pass(2);
  setHidden(true);
  const before = tick.mock.calls.length;
  expect(frames.size).toBe(0);
  pass(60);
  expect(tick).toHaveBeenCalledTimes(before);
  setHidden(false);
  pass(1);
  expect(tick.mock.lastCall?.[0]).toBeGreaterThan(2.5);
  expect(tick.mock.lastCall?.[0]).toBeLessThan(3.5);
});

test('test_clock_when_started_again_keeps_the_time_and_stops_for_good_when_stopped', () => {
  const clock = createClock();
  const stop = clock.start(vi.fn(), 12);
  pass(3);
  stop();
  const tick = vi.fn<(seconds: number) => void>();
  const stopAgain = clock.start(tick, 12);
  expect(tick.mock.calls[0]?.[0]).toBeCloseTo(3, 0);
  stopAgain();
  setHidden(true);
  setHidden(false);
  expect(frames.size).toBe(0);
});
