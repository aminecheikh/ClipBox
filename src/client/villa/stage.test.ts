import { expect, test } from 'vitest';
import type { Place } from '../../scenes/villa/routine.ts';
import { fitView } from '../../scenes/villa/view.ts';
import { arrange, inSight, keyUnder, middleOfSight, scrollFor } from './stage.ts';

const VIEW = fitView({ width: 390, height: 844, density: 3 }, 'auto');
const place = (key: string, x: number, changes: Partial<Place> = {}): Place => ({
  ...{ key, x, y: 150, height: 30, activity: 'talk', spot: null, splash: null },
  ...{ isHidden: false, isSwimming: false, isFlipped: false, isTipsy: false, isWalking: false },
  ...changes,
});
/** As much of an element as the stage uses. */
function fake(changes: object = {}) {
  const style: Record<string, string> = {};
  const classes = new Set<string>();
  const element = {
    ...{ offsetWidth: 100, offsetHeight: 40, offsetTop: 0, classes },
    style: Object.assign(style, {
      setProperty: (name: string, value: string) => (style[name] = value),
    }),
    classList: {
      toggle: (name: string, isOn: boolean) => (isOn ? classes.add(name) : classes.delete(name)),
    },
    ...changes,
  };
  return element as unknown as HTMLElement & { classes: Set<string> };
}
const sceneBox = (scrollLeft: number) =>
  fake({
    ...{ scrollLeft, scrollTop: 0, clientWidth: 390, clientHeight: 844 },
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
  });
const said = { key: 'a', name: null, line: 'Hi', isShouted: false, isAngry: false };

test('test_inSight_when_scrolled_to_the_house_leaves_out_the_pool_and_divers', () => {
  const places = [place('a', 100), place('pool', 600), place('diver', 100, { isHidden: true })];
  expect(inSight(places, VIEW, sceneBox(0)).map(({ key }) => key)).toEqual(['a']);
});

test('test_arrange_when_somebody_talks_moves_buttons_and_shows_the_bubble', () => {
  const bubble = fake();
  const buttons = new Map([['a', fake()]]);
  const parts = { box: sceneBox(0), controls: fake(), bubble, shout: null, buttons };
  arrange([place('a', 100), place('nobody', 120)], VIEW, said, parts);
  expect(bubble.style.visibility).toBe('visible');
  expect(bubble.style.left).toMatch(/^\d+px$/);
  expect(buttons.get('a')!.style.zIndex).toBe('150');
  expect(buttons.get('a')!.style.width).toBe('40px');
});

test('test_arrange_when_the_talker_is_out_of_sight_or_silent_hides_the_bubble', () => {
  const bubble = fake();
  const parts = { box: sceneBox(0), controls: null, bubble, shout: fake(), buttons: new Map() };
  arrange([place('a', 600)], VIEW, said, parts);
  expect(bubble.style.visibility).toBe('hidden');
  arrange([place('a', 100)], VIEW, null, parts);
  expect(bubble.style.visibility).toBe('hidden');
});

test('test_arrange_when_the_controls_cover_the_space_above_puts_the_bubble_below', () => {
  const bubble = fake();
  const box = sceneBox(0);
  const high = [place('a', 100, { y: 5 })];
  const parts = { box, bubble, shout: null, buttons: new Map() };
  arrange(high, VIEW, said, { ...parts, controls: fake({ offsetHeight: 170 }) });
  expect(bubble.classes.has('below')).toBe(true);
  // The controls stand under the scene when a phone is on its side.
  arrange(high, VIEW, said, { ...parts, controls: fake({ offsetHeight: 170, offsetTop: 844 }) });
  expect(bubble.classes.has('below')).toBe(false);
});

test('test_keyUnder_when_a_finger_is_between_two_picks_the_closer_one', () => {
  const places = [place('a', 100), place('b', 110)];
  const box = sceneBox(50);
  const clientX = 109 * VIEW.scale - 50;
  const clientY = (135 + VIEW.offsetY) * VIEW.scale;
  expect(keyUnder({ detail: 1, clientX, clientY }, 'a', { places, view: VIEW, box })).toBe('b');
});

test('test_keyUnder_when_pressed_with_the_keyboard_is_that_button', () => {
  const press = { detail: 0, clientX: 0, clientY: 0 };
  const places = [place('b', 1)];
  expect(keyUnder(press, 'a', { places, view: VIEW, box: sceneBox(0) })).toBe('a');
});

test('test_scrollFor_when_asked_for_a_place_puts_it_in_the_middle', () => {
  const box = sceneBox(0);
  box.scrollLeft = scrollFor(300, VIEW, box);
  expect(middleOfSight(VIEW, box)).toBeCloseTo(300);
});
