import { disc, noise, pick, rect, SHADOW, type Paint, type Palette } from '../pixels.ts';

type TreeColors = readonly [dark: string, mid: string, light: string];
type Tree = {
  x: number;
  /** The row where the trunk meets the grass. */
  base: number;
  radius: number;
  colors: TreeColors;
  trunk?: string;
  blossom?: Palette;
};

export const OAK: TreeColors = ['#356f3f', '#4f9650', '#77b863'];
export const OLIVE: TreeColors = ['#6f8a70', '#8fa88a', '#b3c5a8'];
export const REDBUD: TreeColors = ['#8e4f86', '#bd6fae', '#dd97c8'];
const TREETOPS: Palette = ['#356f3f', '#417f49', '#2c6338'];
const STRIPE = 12;

/** Mown stripes, light and dark in turn. */
export function lawn(paint: Paint, left: number, top: number, right: number, height: number): void {
  for (let x = left; x < right; x += STRIPE * 2) {
    rect(paint, x, top, STRIPE, height, '#8acd5d');
    rect(paint, x + STRIPE, top, STRIPE, height, '#7dc052');
  }
}

/** The dark edge of the woods behind the garden wall. */
export function woods(
  paint: Paint,
  width: number,
  top: number,
  crown: (x: number) => number,
): void {
  rect(paint, 0, top, width, 8, '#2f6a3c');
  for (let x = 0; x < width; x += 9) disc(paint, x, top + crown(x), 6, pick(TREETOPS, x));
}

export function cypress(paint: Paint, x: number, base: number, tall = 34): void {
  rect(paint, x - 6, base - 1, 13, 3, SHADOW);
  for (let row = 0; row < tall; row += 1) {
    const half = Math.min(1 + Math.floor(row / 4), 5);
    const y = base - tall + row;
    rect(paint, x - half, y, half * 2, 1, '#2f7046');
    rect(paint, x - half, y, Math.max(1, half - 1), 1, '#48915a');
    if (noise(x + row) > 0.55) rect(paint, x + 1, y, 2, 1, '#235a3a');
  }
}

export function tree(paint: Paint, { x, base, radius, colors, trunk, blossom }: Tree): void {
  const [dark, mid, light] = colors;
  const part = (share: number) => Math.round(radius * share);
  const y = base - part(1.7);
  disc(paint, x + 3, base, part(0.8), SHADOW, 0.3);
  rect(paint, x - 2, base - radius, 4, radius + 1, trunk ?? '#7a5a48');
  rect(paint, x - 2, base - radius, 1, radius + 1, '#a48672');
  disc(paint, x, y, radius, dark);
  disc(paint, x - part(0.55), y + part(0.35), part(0.6), dark);
  disc(paint, x + part(0.6), y + part(0.3), part(0.55), dark);
  disc(paint, x - 1, y - 2, part(0.8), mid);
  disc(paint, x - part(0.3), y - part(0.35), part(0.42), light);
  for (let i = 0; i < radius * 5; i += 1) {
    const angle = noise(x + i) * 6.28;
    const away = Math.sqrt(noise(i * 3 + x)) * radius;
    const color = blossom && i % 2 ? pick(blossom, i + x) : pick([dark, light, mid], i);
    rect(paint, x + Math.cos(angle) * away, y + Math.sin(angle) * away, 2, 1, color);
  }
}

/** Seen from above, with `front` rows of its shaded side. */
export function hedge(
  paint: Paint,
  [x, y, width, height]: readonly [number, number, number, number],
  front = 7,
): void {
  const edge = y + height - front;
  rect(paint, x + 2, y + height, width, 3, SHADOW);
  rect(paint, x, y, width, height, '#5da34f');
  rect(paint, x, edge, width, front, '#3b7d3f');
  rect(paint, x, y, width, 1, '#8ccb6b');
  for (let i = 0; i < (width * height) / 9; i += 1) {
    const leafX = x + noise(i + x) * (width - 2);
    const leafY = y + noise(i * 7 + y) * (height - 1);
    const colors: Palette = leafY > edge ? ['#2f6a37', '#4a9049'] : ['#4a9049', '#7dbd62'];
    rect(paint, leafX, leafY, 2, 1, pick(colors, i));
  }
}

export function pot(paint: Paint, x: number, y: number, flower = '#ff6f91'): void {
  rect(paint, x - 4, y - 6, 9, 7, '#c9633c');
  rect(paint, x - 5, y - 7, 11, 2, '#e0815a');
  disc(paint, x, y - 10, 5, '#4b9a4e');
  for (let i = 0; i < 6; i += 1) {
    rect(paint, x - 4 + noise(x + i) * 7, y - 14 + noise(y + i) * 6, 2, 1, flower);
  }
}

export function hibiscus(paint: Paint, x: number, y: number): void {
  disc(paint, x, y - 2, 8, '#357a3f');
  disc(paint, x - 2, y - 4, 5, '#56a556');
  rect(paint, x - 4, y - 3, 2, 2, '#ff4a5c');
  rect(paint, x + 3, y - 6, 2, 2, '#ff4a5c');
  rect(paint, x + 2, y + 1, 2, 2, '#ff4a5c');
}
