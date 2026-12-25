import { disc, layer, noise, rect, shade, SHADOW, type Paint, type Palette } from '../pixels.ts';
import { stones } from './buildings.ts';
import { VILLA } from './layout.ts';
import { cypress, lawn, woods } from './plants.ts';
import type { View } from './view.ts';

type Ridge = { color: string; rise: number; length: number; bumps: number; shift: number };

const SKY: Palette = ['#7fd3ee', '#93dbf0', '#a9e4f2', '#c1ecf3', '#daf4f1'];
const FRONT_RIDGE: Ridge = { color: '#69ab5c', rise: 0.36, length: 33, bumps: 4, shift: 4 };
const RIDGES: readonly Ridge[] = [
  { color: '#a8d3b4', rise: 1, length: 70, bumps: 9, shift: 0 },
  { color: '#86c07f', rise: 0.68, length: 46, bumps: 7, shift: 2 },
  FRONT_RIDGE,
];
const HIGHEST_HILLS = 62;
const CLOUD = '#ffffff';
const CLOUD_SHADE = '#d5eef5';

function ridgeTop({ rise, length, bumps, shift }: Ridge, x: number, horizon: number): number {
  const hills = Math.min(horizon * 0.5, HIGHEST_HILLS);
  const from = x + shift * 60;
  const size = (bumps * hills) / HIGHEST_HILLS;
  const waves =
    Math.sin(from / length) * size + Math.sin(from / (length * 0.37) + shift) * size * 0.45;
  return Math.round(horizon - hills * rise - waves);
}

function skyAndSun(paint: Paint, width: number, horizon: number): void {
  SKY.forEach((color, i) => {
    rect(paint, 0, Math.floor((horizon * i) / 5), width, Math.ceil(horizon / 5) + 1, color);
  });
  if (horizon <= 60) return;
  const [x, y] = [Math.round(width * 0.8), Math.round(horizon * 0.36)];
  const radius = Math.min(17, Math.round(horizon * 0.2));
  disc(paint, x, y, radius + 4, '#ffe89a');
  disc(paint, x, y, radius, '#ffd24a');
  disc(paint, x - 2, y - 2, radius - 5, '#ffe27a');
}

function hills(paint: Paint, width: number, horizon: number): void {
  for (const ridge of RIDGES) {
    for (let x = 0; x < width; x += 1) {
      const top = ridgeTop(ridge, x, horizon);
      rect(paint, x, top, 1, horizon - top + 4, ridge.color);
      rect(paint, x, top, 1, 1, shade(ridge.color, 1.12));
    }
  }
  if (horizon <= 60) return;
  for (let i = 0; i < width / 34; i += 1) {
    const x = Math.round(i * 34 + noise(i + 5) * 24);
    cypress(paint, x, ridgeTop(FRONT_RIDGE, x, horizon) + 3, 12 + Math.round(noise(i) * 7));
  }
}

function vine(paint: Paint, x: number, y: number): void {
  rect(paint, x + 5, y - 4, 2, 6, '#7a5a48');
  disc(paint, x + 6, y - 6, 5, '#3f8a45');
  disc(paint, x + 5, y - 7, 3, '#69b355');
  if (noise(x + y) <= 0.45) return;
  rect(paint, x + 3, y - 4, 2, 3, '#7b4a9a');
  rect(paint, x + 8, y - 5, 2, 3, '#8f5bb0');
}

function vineyard(paint: Paint, { width, height }: View, top: number): void {
  rect(paint, 0, top, width, height - top, '#9ccc5f');
  stones(paint, [0, top, width, 7], 8);
  rect(paint, 0, top, width, 1, '#e8d3a8');
  rect(paint, 0, top + 7, width, 2, SHADOW);
  for (let row = 0; top + 20 + row * 17 < height + 8; row += 1) {
    const y = top + 20 + row * 17;
    rect(paint, 0, y, width, 4, '#c79a62');
    rect(paint, 0, y + 3, width, 1, '#ad8350');
    for (let x = -(row % 2) * 6; x < width; x += 12) vine(paint, x, y);
  }
}

/** Sky, hills and vineyards, as large as the screen needs. The villa goes on top of it. */
export function createSurroundings(view: View): HTMLCanvasElement {
  const { width, height, offsetX, offsetY: horizon } = view;
  return layer(width, height, (paint) => {
    skyAndSun(paint, width, horizon);
    hills(paint, width, horizon);
    lawn(paint, (offsetX % 24) - 24, horizon, width, VILLA.height);
    woods(paint, width, horizon, (x) => 2 + Math.round(noise(x) * 4));
    if (offsetX > 0) {
      const right = offsetX + 714;
      stones(paint, [0, horizon + 9, offsetX + 6, 9], 4);
      stones(paint, [right, horizon + 9, width - right, 9], 5);
    }
    const bottom = horizon + VILLA.height;
    if (height > bottom) vineyard(paint, view, bottom);
  });
}

function cloud(paint: Paint, x: number, y: number): void {
  rect(paint, x + 8, y, 22, 6, CLOUD);
  rect(paint, x + 2, y + 5, 40, 7, CLOUD);
  rect(paint, x, y + 9, 50, 6, CLOUD);
  rect(paint, x + 3, y + 13, 44, 2, CLOUD_SHADE);
}

/** Clouds behind the hills and the villa, when there is sky to see. */
export function skyClouds(paint: Paint, { width, offsetY }: View, drift: number): void {
  const span = width + 120;
  for (const [across, down, speed] of [
    [0.06, 0.12, 1],
    [0.36, 0.3, 1.5],
    [0.66, 0.08, 0.8],
    [0.9, 0.42, 1.2],
  ] as const) {
    const x = Math.round((across * span + drift * 2.2 * speed) % span) - 60;
    cloud(paint, x, Math.round(offsetY * down));
  }
}

/** Clouds passing over the garden with their shadows, when the villa fills the screen. */
export function gardenClouds(paint: Paint, drift: number): void {
  for (const [start, y, speed] of [
    [20, -4, 2.4],
    [330, -6, 2.9],
    [600, -3, 3.4],
  ] as const) {
    const x = ((start + drift * speed + 60) % (VILLA.width + 120)) - 60;
    rect(paint, x + 26, y + 58, 46, 9, 'rgb(43 36 64 / .08)');
    cloud(paint, x, y);
  }
}
