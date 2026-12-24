import { VILLA } from './layout.ts';

export type Screen = { width: number; height: number; density: number };
export type ViewMode = 'auto' | 'whole' | 'close';
export type View = {
  /** Screen pixels for one scene pixel. */
  scale: number;
  isWhole: boolean;
  /** The size of the canvas in scene pixels. It can be larger than the villa, or wider than the screen. */
  width: number;
  height: number;
  /** Where the villa starts on the canvas. */
  offsetX: number;
  offsetY: number;
};

/** Below this a friend is too small to tap, so phones start close up. */
const SMALLEST_SCALE = 1.2;
const UPRIGHT = 0.8;
/** How much of the villa's width an upright phone shows. */
const CLOSE_UP_WIDTH = 200;
const SMALLEST_CLOSE_UP = 1.6;
/** Even pixels look best, unless they would leave more than this empty on both sides. */
const WELL_FILLED = 0.9;
/** The villa sits a little below the middle, under its sky. */
const SKY_SHARE = 0.6;

function wholeScale({ width, height, density }: Screen, fits: number): number {
  const even = Math.floor(fits * density) / density;
  const isWellFilled =
    even * VILLA.width >= width * WELL_FILLED || even * VILLA.height >= height * WELL_FILLED;
  return even > 0 && isWellFilled ? even : fits;
}

function closeScale({ width, height, density }: Screen, isUpright: boolean): number {
  if (isUpright) {
    return Math.max(SMALLEST_CLOSE_UP, Math.round((width / CLOSE_UP_WIDTH) * density) / density);
  }
  const fills = Math.max(width / VILLA.width, height / VILLA.height);
  return Math.ceil(fills * density) / density;
}

/** How the villa fits a screen: all of it with scenery around, or close up and wider than the screen. */
export function fitView(screen: Screen, mode: ViewMode): View {
  const width = Math.max(1, screen.width);
  const height = Math.max(1, screen.height);
  const size = { width, height, density: screen.density > 0 ? screen.density : 1 };
  const fits = Math.min(width / VILLA.width, height / VILLA.height);
  const isWhole = mode === 'auto' ? fits >= SMALLEST_SCALE : mode === 'whole';
  const isUpright = !isWhole && width < height * UPRIGHT;
  const scale = isWhole ? wholeScale(size, fits) : closeScale(size, isUpright);
  const across = isWhole ? Math.ceil(width / scale) : VILLA.width;
  const down = isWhole || isUpright ? Math.ceil(height / scale) : VILLA.height;
  const canvas = { width: Math.max(VILLA.width, across), height: Math.max(VILLA.height, down) };
  return {
    ...{ scale, isWhole, ...canvas },
    offsetX: Math.floor((canvas.width - VILLA.width) / 2),
    offsetY: Math.round((canvas.height - VILLA.height) * SKY_SHARE),
  };
}
