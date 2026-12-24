import { describe, expect, test } from 'vitest';
import { starterLook, type Look } from '../../shared/look.ts';
import { FRAME_HEIGHT, FRAME_WIDTH, partsOf, POSES, type Part } from './parts.ts';

const plain: Look = { ...starterLook('plain'), style: 'short', skin: '#dfa67c', grin: false };
const colorsOf = (parts: readonly Part[]) => new Set(parts.map(([, , , , color]) => color));
const face = (look: Look) => {
  const head = partsOf(look, 'stand').find(
    ([, , width, height, color]) => width === 10 && height === 8 && color === look.skin,
  );
  if (!head) throw new Error('this look has no head');
  return head;
};

describe('partsOf', () => {
  test.each(POSES)('test_partsOf_when_pose_is_%s_stays_inside_the_frame', (pose) => {
    for (let seed = 0; seed < 50; seed += 1) {
      const parts = partsOf(starterLook(`${seed}`), pose);
      expect(parts.length).toBeGreaterThan(20);
      for (const [x, y, width, height, color] of parts) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(width).toBeGreaterThan(0);
        expect(height).toBeGreaterThan(0);
        expect(x + width).toBeLessThanOrEqual(FRAME_WIDTH);
        expect(y + height).toBeLessThanOrEqual(FRAME_HEIGHT);
        expect(color).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  test('test_partsOf_when_in_the_water_keeps_face_marks_and_drops_clothes_marks', () => {
    const look: Look = {
      ...plain,
      marks: [[5, 15, 2, 2, '#010203']],
      faceMarks: [[5, 8, 1, 1, '#040506']],
    };
    for (const pose of ['wet', 'wetReach', 'madWet'] as const) {
      expect(colorsOf(partsOf(look, pose))).toContain('#040506');
      expect(colorsOf(partsOf(look, pose))).not.toContain('#010203');
    }
    expect(colorsOf(partsOf(look, 'stand'))).toContain('#040506');
    expect(colorsOf(partsOf(look, 'stand'))).toContain('#010203');
  });

  test('test_partsOf_when_in_the_water_swaps_jacket_and_top_for_swimwear', () => {
    const look: Look = { ...plain, top: '#112233', jacket: '#445566', swim: '#778899' };
    const dry = colorsOf(partsOf(look, 'stand'));
    const wet = colorsOf(partsOf(look, 'wet'));
    expect(dry).toContain('#445566');
    expect(dry).toContain('#112233');
    expect(wet).toContain('#778899');
    expect(wet).not.toContain('#445566');
    expect(wet).not.toContain('#112233');
  });

  test('test_partsOf_when_there_is_no_swimwear_shows_skin', () => {
    const bare: Look = { ...plain, top: '#112233', swim: undefined };
    expect(colorsOf(partsOf(bare, 'wet'))).not.toContain('#112233');
  });

  test.each(['reach', 'wetReach', 'roof'] as const)(
    'test_partsOf_when_pose_is_%s_has_both_hands_above_the_head',
    (pose) => {
      const [headX, headY, headWidth] = face(plain);
      const middle = headX + headWidth / 2;
      const hands = partsOf(plain, pose).filter(
        ([, y, , height, color]) => color === plain.skin && y + height <= headY,
      );
      expect(hands.some(([x, , width]) => x + width <= middle)).toBe(true);
      expect(hands.some(([x]) => x >= middle)).toBe(true);
    },
  );

  test('test_partsOf_when_mad_recolours_the_skin_only_for_a_shouter', () => {
    expect(partsOf(plain, 'mad')).toEqual(partsOf(plain, 'stand'));
    expect(partsOf(plain, 'madWet')).toEqual(partsOf(plain, 'wet'));
    const shouter: Look = { ...plain, habit: 'shouter' };
    expect(colorsOf(partsOf(shouter, 'stand'))).toContain(plain.skin);
    for (const pose of ['mad', 'madWet'] as const) {
      expect(colorsOf(partsOf(shouter, pose))).not.toContain(plain.skin);
    }
  });

  test('test_partsOf_when_walking_lifts_one_foot_at_a_time', () => {
    const [stand, stepA, stepB] = (['stand', 'stepA', 'stepB'] as const).map((pose) =>
      JSON.stringify(partsOf(plain, pose)),
    );
    expect(new Set([stand, stepA, stepB]).size).toBe(3);
  });

  test('test_partsOf_when_called_leaves_the_look_alone', () => {
    const look: Look = { ...plain, marks: [[24, 24, 24, 24, '#010203']] };
    const before = structuredClone(look);
    POSES.forEach((pose) => partsOf(look, pose));
    expect(look).toEqual(before);
  });
});
