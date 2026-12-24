import { beforeEach, expect, test, vi } from 'vitest';
import { createGrab } from './grab.ts';

const scene = {
  scrollLeft: 300,
  scrollTop: 10,
  setPointerCapture: vi.fn(),
  scrollTo: vi.fn((to: { left: number; top: number }) => {
    scene.scrollLeft = to.left;
    scene.scrollTop = to.top;
  }),
};
const element = scene as unknown as HTMLElement;
const pointer = (clientX: number, clientY = 100, pointerType = 'mouse', button = 0) => ({
  ...{ clientX, clientY, pointerType, button, pointerId: 1 },
});

beforeEach(() => {
  Object.assign(scene, { scrollLeft: 300, scrollTop: 10 });
  vi.clearAllMocks();
});

test('test_grab_when_mouse_pulls_moves_the_scene_and_swallows_the_click', () => {
  const grab = createGrab();
  grab.press(element, pointer(200));
  expect(grab.pull(element, pointer(150, 104))).toBe(true);
  expect([scene.scrollLeft, scene.scrollTop]).toEqual([350, 6]);
  grab.letGo();
  expect(grab.pull(element, pointer(100))).toBe(false);
  expect(grab.wasPull()).toBe(true);
  expect(grab.wasPull()).toBe(false);
});

test('test_grab_when_the_hand_only_shakes_is_still_a_click', () => {
  const grab = createGrab();
  grab.press(element, pointer(200));
  expect(grab.pull(element, pointer(203, 102))).toBe(false);
  grab.letGo();
  expect(scene.scrollLeft).toBe(300);
  expect(grab.wasPull()).toBe(false);
});

test('test_grab_when_it_is_a_finger_or_another_button_leaves_it_to_the_browser', () => {
  for (const other of [pointer(200, 100, 'touch'), pointer(200, 100, 'mouse', 2)]) {
    const grab = createGrab();
    grab.press(element, other);
    expect(grab.pull(element, pointer(100))).toBe(false);
  }
});

test('test_grab_when_pressed_again_forgets_the_last_pull', () => {
  const grab = createGrab();
  grab.press(element, pointer(200));
  grab.pull(element, pointer(100));
  grab.letGo();
  grab.press(element, pointer(200, 100, 'touch'));
  expect(grab.wasPull()).toBe(false);
});
