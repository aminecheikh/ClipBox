import { disc, INK, noise, pick, rect, SHADOW, type Paint, type Palette } from '../pixels.ts';
import { stones } from './buildings.ts';
import { hedge, hibiscus, pot } from './plants.ts';
import { drawSignText } from './sign.ts';

const GRAVEL = '#e6dcc3';
const POST = '#7b3f22';
const CREAM = '#fffdf5';
const PEBBLES: Palette = ['#cbbd9d', '#f7f1e0', '#bfb08f'];
const PATIO: Palette = ['#cdbfa6', '#b9aa90', '#ddd0b8', '#c4b196'];
const DECK: Palette = ['#e0a27f', '#d99873', '#e8b08e', '#d68f6b'];

export function driveWithGate(paint: Paint): void {
  for (let y = 29; y < 176; y += 1) {
    const middle = y < 110 ? 40 + (y - 29) * 0.4 : 72;
    rect(paint, middle - 10 + noise(y) * 2, y, 20 + noise(y + 5) * 2, 1, GRAVEL);
  }
  rect(paint, 62, 172, 182, 56, GRAVEL);
  rect(paint, 66, 168, 174, 64, GRAVEL);
  for (let i = 0; i < 420; i += 1) {
    const [x, y] = [64 + noise(i) * 178, 170 + noise(i + 77) * 60];
    rect(paint, x, y, 1 + (i % 2), 1, pick(PEBBLES, i));
  }
  stones(paint, [6, 10, 10, 22], 1);
  stones(paint, [68, 10, 10, 22], 2);
  rect(paint, 16, 14, 52, 2, INK);
  for (let x = 17; x < 68; x += 4) rect(paint, x, 12, 1, 18, INK);
  rect(paint, 16, 28, 52, 1, INK);
  rect(paint, 41, 12, 2, 18, '#5a5470');
}

export function footpath(paint: Paint): void {
  for (let x = 300; x < 450; x += 1) {
    const top = 146 - (x - 300) * 0.2;
    rect(paint, x, top, 1, 18, '#e2d5b6');
    if (x % 5 === 0) rect(paint, x, top + noise(x) * 16, 3, 1, '#c8b892');
  }
}

/** The board over the hot tub, which stands in front of whoever walks behind it. */
export const TUB_SIGN = { x: 317, y: 140, width: 64, height: 13, posts: [322, 374] } as const;
export const signPost = (paint: Paint, x: number, top: number, height: number): void =>
  rect(paint, x, top, 2, height, POST);

export function hotTub(paint: Paint, sign: string | null): void {
  rect(paint, 312, 168, 74, 58, '#a3947a');
  for (let y = 168; y < 224; y += 6) {
    for (let x = 312; x < 384; x += 9) {
      rect(paint, x + noise(x + y) * 3, y + noise(x * y) * 2, 8, 5, pick(PATIO, x + y * 3));
    }
  }
  TUB_SIGN.posts.forEach((x) => signPost(paint, x, 142, 22));
  rect(paint, TUB_SIGN.x, TUB_SIGN.y, TUB_SIGN.width, TUB_SIGN.height, INK);
  rect(paint, 318, 141, 62, 11, '#d39a5c');
  rect(paint, 318, 141, 62, 2, '#e8b87c');
  if (sign) drawSignText(paint, sign, 349, 144);
  rect(paint, 325, 210, 52, 4, SHADOW);
  rect(paint, 325, 178, 50, 32, INK);
  rect(paint, 326, 179, 48, 20, CREAM);
  rect(paint, 330, 182, 40, 16, '#8fe0ee');
  rect(paint, 330, 182, 40, 2, '#5fbfd6');
  hibiscus(paint, 384, 208);
  hibiscus(paint, 318, 212);
}

/** What hides the legs of the people in the hot tub. */
export function hotTubFront(paint: Paint): void {
  rect(paint, 326, 199, 48, 2, CREAM);
  rect(paint, 326, 201, 48, 9, '#5a3f38');
  for (let y = 203; y < 210; y += 3) rect(paint, 326, y, 48, 1, '#48302b');
  rect(paint, 348, 201, 4, 9, '#3d2824');
  for (const [x, y] of [
    [384, 222],
    [318, 226],
  ] as const) {
    rect(paint, x - 5, y - 11, 11, 12, CREAM);
    rect(paint, x + 3, y - 11, 3, 12, '#ddd8ea');
  }
}

function deck(paint: Paint): void {
  rect(paint, 434, 84, 268, 142, '#d99873');
  for (let y = 84; y < 222; y += 5) {
    const shift = (Math.floor(y / 5) % 2) * 5;
    for (let x = 436; x < 700; x += 10) {
      const room = 700 - x - shift;
      rect(paint, x + shift, y, Math.min(10, room), 5, '#c98766');
      rect(paint, x + shift, y, Math.min(9, room), 4, pick(DECK, x + y * 5));
    }
  }
}

/** The water with its round steps in the middle of the long side. */
function basin(paint: Paint): void {
  disc(paint, 554, 134, 21, '#d8cba6');
  rect(paint, 446, 129, 216, 88, '#d8cba6');
  disc(paint, 554, 133, 20, '#f7edd0');
  rect(paint, 446, 128, 216, 87, '#f7edd0');
  for (let x = 456; x < 660; x += 14) rect(paint, x, 210, 1, 5, '#dccfa8');
  disc(paint, 554, 134, 15, '#d3f6f2');
  disc(paint, 554, 135, 11, '#b2eeec');
  disc(paint, 554, 136, 7, '#8ee4e6');
  rect(paint, 452, 134, 204, 76, '#4fd0d3');
  rect(paint, 560, 134, 96, 76, '#41c3cb');
  rect(paint, 610, 134, 46, 76, '#35b4c1');
  rect(paint, 452, 134, 88, 4, '#259aa6');
  rect(paint, 568, 134, 88, 4, '#259aa6');
  rect(paint, 540, 134, 28, 6, '#8ee4e6');
  rect(paint, 542, 140, 24, 3, '#6fdadd');
}

function goal(paint: Paint, x: number, y: number): void {
  rect(paint, x, y, 9, 32, 'rgb(255 255 255 / .35)');
  for (let row = 0; row < 32; row += 3) rect(paint, x, y + row, 9, 1, '#ffffff');
  for (let column = 0; column < 9; column += 3) rect(paint, x + column, y, 1, 32, '#ffffff');
  rect(paint, x - 1, y - 2, 11, 2, '#e2483f');
  rect(paint, x - 1, y + 32, 11, 2, '#e2483f');
}

function lounger(paint: Paint, x: number, y: number): void {
  rect(paint, x - 9, y - 23, 21, 32, SHADOW);
  rect(paint, x - 10, y - 26, 20, 33, '#b7b1c4');
  rect(paint, x - 9, y - 26, 18, 32, '#ffffff');
  rect(paint, x - 7, y - 24, 14, 28, '#d8c9b4');
  for (let row = 0; row < 28; row += 3) rect(paint, x - 7, y - 24 + row, 14, 1, '#c9b89f');
  rect(paint, x - 7, y - 14, 14, 1, '#ffffff');
}

function outdoorSofa(paint: Paint): void {
  for (const [x, y, width, height] of [
    [676, 142, 20, 11],
    [680, 158, 14, 20],
  ] as const) {
    rect(paint, x, y, width, height, INK);
    rect(paint, x + 1, y + 1, width - 2, height - 2, '#5c5866');
    rect(paint, x + 3, y + 3, width - 6, height - 5, '#8b8794');
  }
  rect(paint, 668, 158, 9, 9, '#4a4654');
}

export function pool(paint: Paint): void {
  deck(paint);
  basin(paint);
  goal(paint, 455, 155);
  goal(paint, 645, 155);
  [478, 504, 530, 578, 604, 630].forEach((x) => lounger(paint, x, 110));
  outdoorSofa(paint);
  hedge(paint, [702, 84, 12, 140]);
  hedge(paint, [430, 224, 284, 13], 8);
  pot(paint, 440, 222);
  pot(paint, 694, 222);
  pot(paint, 440, 100, '#ffe14d');
}
