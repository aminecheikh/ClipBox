import { expect, test } from 'vitest';
import { VILLA } from './layout.ts';
import { fitView } from './view.ts';

const LAPTOP = { width: 1440, height: 900, density: 1 };
const PHONE = { width: 390, height: 844, density: 3 };
const SIDEWAYS = { width: 844, height: 390, density: 3 };
const OLD_PHONE = { width: 360, height: 640, density: 1 };

test.each([
  [LAPTOP, { scale: 2, isWhole: true }],
  [PHONE, { scale: 2, isWhole: false }],
  [SIDEWAYS, { scale: 5 / 3, isWhole: false }],
])('test_fitView_when_screen_is_%j_fits', (screen, fit) =>
  expect(fitView(screen, 'auto')).toMatchObject(fit),
);

test.each([LAPTOP, PHONE, SIDEWAYS, OLD_PHONE])(
  'test_fitView_when_whole_on_%j_shows_all_of_the_villa',
  (screen) => {
    const view = fitView(screen, 'whole');
    expect(view.isWhole).toBe(true);
    expect(VILLA.width * view.scale).toBeLessThanOrEqual(screen.width + 0.001);
    expect(VILLA.height * view.scale).toBeLessThanOrEqual(screen.height + 0.001);
    expect(view.offsetX + VILLA.width).toBeLessThanOrEqual(view.width);
    expect(view.offsetY + VILLA.height).toBeLessThanOrEqual(view.height);
  },
);

test.each([LAPTOP, PHONE, SIDEWAYS, OLD_PHONE])(
  'test_fitView_when_close_on_%j_leaves_no_empty_edge',
  (screen) => {
    const view = fitView(screen, 'close');
    expect(view.isWhole).toBe(false);
    expect(view.width * view.scale).toBeGreaterThanOrEqual(screen.width - 0.001);
    expect(view.height * view.scale).toBeGreaterThanOrEqual(screen.height - 0.001);
  },
);

test.each(['auto', 'whole', 'close'] as const)(
  'test_fitView_when_the_screen_has_no_size_yet_and_mode_is_%s_gives_usable_numbers',
  (mode) => {
    const view = fitView({ width: 0, height: 0, density: 0 }, mode);
    for (const value of [view.scale, view.width, view.height]) {
      expect(Number.isFinite(value)).toBe(true);
      expect(value).toBeGreaterThan(0);
    }
  },
);
