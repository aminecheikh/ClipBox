import { expect, test } from 'vitest';
import { VILLA } from '../../scenes/villa/layout.ts';
import { fitView } from '../../scenes/villa/view.ts';
import { bubbleSpot, buttonBox, nearestTo, tubBox } from './overlay.ts';

const PHONE = fitView({ width: 390, height: 844, density: 3 }, 'auto');
const TINY = fitView({ width: 360, height: 640, density: 1 }, 'whole');
const at = (key: string, x: number, y: number) => ({ key, x, y, height: 30 });

test('test_buttonBox_when_close_up_covers_the_character', () => {
  const box = buttonBox(at('a', 100, 150), PHONE);
  const feet = (150 + PHONE.offsetY) * PHONE.scale;
  expect(box.left + box.width / 2).toBeCloseTo((100 + PHONE.offsetX) * PHONE.scale);
  expect(box.top).toBeLessThanOrEqual(feet - 30 * PHONE.scale);
  expect(box.top + box.height).toBeGreaterThanOrEqual(feet);
});

test.each([PHONE, TINY])('test_buttonBox_when_view_is_%j_is_large_enough_to_tap', (view) => {
  const { width, height } = buttonBox({ ...at('a', 100, 150), height: 20 }, view);
  expect(width).toBeGreaterThanOrEqual(40);
  expect(height).toBeGreaterThanOrEqual(40);
});

test('test_tubBox_when_close_up_covers_people_in_the_tub', () => {
  const { x, y } = VILLA.spots.tub1!;
  const tub = tubBox(PHONE);
  const person = buttonBox({ x, y, height: 23 }, PHONE);
  expect(tub.left).toBeLessThan(person.left + person.width);
  expect(tub.left + tub.width).toBeGreaterThan(person.left);
  expect(tub.top).toBeLessThan(person.top);
});

test('test_nearestTo_when_buttons_overlap_picks_the_one_under_the_finger', () => {
  const places = [at('a', 100, 150), at('b', 112, 150)];
  const finger = (x: number) => ({
    x: (x + TINY.offsetX) * TINY.scale,
    y: (135 + TINY.offsetY) * TINY.scale,
  });
  expect(nearestTo(finger(101), places, TINY)).toBe('a');
  expect(nearestTo(finger(110), places, TINY)).toBe('b');
  expect(nearestTo(finger(110), [], TINY)).toBeNull();
});

const SEEN = { left: 200, top: 60, width: 360, height: 500 };
const SIZE = { width: 200, height: 60 };
const head = { left: 380, top: 300, width: 40, height: 60 };

test('test_bubbleSpot_when_there_is_room_floats_over_the_head', () => {
  const spot = bubbleSpot(head, SIZE, SEEN);
  expect(spot.left).toBe(300);
  expect(spot.top + SIZE.height).toBeLessThan(head.top);
});

test.each([190, 540])('test_bubbleSpot_when_character_is_at_edge_%i_stays_in_sight', (left) => {
  const spot = bubbleSpot({ ...head, left }, SIZE, SEEN);
  expect(spot.left).toBeGreaterThanOrEqual(SEEN.left);
  expect(spot.left + SIZE.width).toBeLessThanOrEqual(SEEN.left + SEEN.width);
});

test('test_bubbleSpot_when_there_is_no_room_above_goes_below_the_feet', () => {
  const high = { ...head, top: 70 };
  expect(bubbleSpot(high, SIZE, SEEN).top).toBeGreaterThanOrEqual(high.top + high.height);
});

test('test_bubbleSpot_when_pushed_aside_still_points_at_the_character', () => {
  for (const left of [230, 380, 500]) {
    const spot = bubbleSpot({ ...head, left }, SIZE, SEEN);
    expect(spot.left + spot.tail).toBe(left + head.width / 2);
    expect(spot.isBelow).toBe(false);
  }
  expect(bubbleSpot({ ...head, top: 70 }, SIZE, SEEN).isBelow).toBe(true);
});

test('test_bubbleSpot_when_character_is_almost_gone_keeps_the_tail_on_the_bubble', () => {
  const { tail } = bubbleSpot({ ...head, left: 170 }, SIZE, SEEN);
  expect(tail).toBeGreaterThan(8);
});

test('test_bubbleSpot_when_there_is_no_room_at_all_stays_in_sight', () => {
  const spot = bubbleSpot({ ...head, top: 70, height: 480 }, SIZE, SEEN);
  expect(spot.top).toBeGreaterThanOrEqual(SEEN.top);
  expect(spot.top + SIZE.height).toBeLessThanOrEqual(SEEN.top + SEEN.height);
});
