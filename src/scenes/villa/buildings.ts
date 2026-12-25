import { disc, INK, noise, pick, rect, SHADOW, type Paint, type Palette } from '../pixels.ts';
import { pot } from './plants.ts';

type Box = readonly [x: number, y: number, width: number, height: number];

const STONE: Palette = ['#d6ab72', '#c4945c', '#e2c08d', '#b98350', '#cfa069', '#9c7450'];
const ROOF_TILES: Palette = ['#c67350', '#b8654a', '#d58a62', '#a9604a'];
const TERRACE: Palette = ['#c27a5c', '#b56d52', '#cf8c6c'];
const GLASS = '#bfe6ee';
const CREAM = '#fffdf5';
const POST = '#7b3f22';

/** A wall of uneven stones. */
export function stones(paint: Paint, [x, y, width, height]: Box, seed: number): void {
  rect(paint, x, y, width, height, '#a57a4c');
  for (let row = 0; row < height; row += 4) {
    for (let column = -(row % 8) / 2; column < width; column += 7) {
      const left = Math.max(column, 0);
      const wide = Math.min(6, width - left);
      if (wide <= 1) continue;
      const color = pick(STONE, seed + column * 3 + row * 11);
      rect(paint, x + left, y + row, wide, Math.min(3, height - row), color);
    }
  }
}

function shutteredWindow(paint: Paint, x: number, y: number, height = 13): void {
  rect(paint, x - 1, y - 1, 11, height + 2, '#efe0bd');
  rect(paint, x, y, 9, height, '#4d4a66');
  rect(paint, x + 1, y + 1, 3, 4, GLASS);
  rect(paint, x - 8, y - 1, 7, height + 2, '#9a4f2a');
  for (let slat = 0; slat < height - 1; slat += 2) rect(paint, x - 7, y + slat, 5, 1, '#7b3b1e');
}

function outsideStairs(paint: Paint): void {
  rect(paint, 270, 92, 14, 36, '#8f8577');
  for (let step = 0; step < 7; step += 1) {
    rect(paint, 270, 92 + step * 5, 14, 3, '#d8cdb6');
    rect(paint, 270, 95 + step * 5, 14, 2, '#a99d88');
  }
  rect(paint, 283, 82, 1, 46, INK);
}

function roof(paint: Paint): void {
  const [left, right, top, bottom] = [102, 276, 26, 62];
  rect(paint, left, top, right - left, bottom - top, '#8e4a33');
  for (let y = top; y < bottom; y += 4) {
    const shift = Math.floor((y / 4) % 2) * 3;
    for (let x = left; x < right; x += 6) {
      const room = right - x - shift;
      rect(paint, x + shift, y, Math.min(6, room), 4, '#8e4a33');
      rect(paint, x + shift, y, Math.min(5, room), 3, pick(ROOF_TILES, x * 3 + y));
    }
  }
  rect(paint, left, 60, right - left, 3, '#6d3a2b');
  for (let x = 104; x < 274; x += 6) rect(paint, x, 63, 3, 2, '#8a5a3c');
}

function chimneyAndAntenna(paint: Paint): void {
  rect(paint, 244, 12, 11, 22, '#b9b3a6');
  rect(paint, 244, 12, 3, 22, '#d4cfc4');
  rect(paint, 242, 9, 15, 4, '#a5563a');
  rect(paint, 245, 10, 9, 2, INK);
  rect(paint, 222, 10, 1, 18, '#6b6780');
  [11, 14, 17].forEach((y, i) => rect(paint, 216 + i, y, 13 - i * 2, 1, '#6b6780'));
}

function doorWithAwning(paint: Paint): void {
  rect(paint, 203, 97, 20, 31, '#efe0bd');
  rect(paint, 205, 99, 16, 29, '#5b4a58');
  rect(paint, 207, 101, 5, 23, GLASS);
  rect(paint, 214, 101, 5, 23, '#93c8d6');
  rect(paint, 194, 97, 9, 31, POST);
  rect(paint, 223, 97, 9, 31, POST);
  [196, 199, 225, 228].forEach((x) => rect(paint, x, 98, 1, 29, '#9a5a34'));
  rect(paint, 192, 90, 42, 2, '#d9d4c8');
  rect(paint, 190, 92, 46, 6, CREAM);
  for (let x = 190; x < 236; x += 6) rect(paint, x, 98, 4, 2, CREAM);
}

export function house(paint: Paint): void {
  outsideStairs(paint);
  rect(paint, 108, 128, 168, 5, SHADOW);
  stones(paint, [108, 62, 162, 66], 5);
  roof(paint);
  chimneyAndAntenna(paint);
  [128, 168, 214].forEach((x) => shutteredWindow(paint, x, 74));
  [128, 164].forEach((x) => shutteredWindow(paint, x, 104, 14));
  rect(paint, 187, 66, 2, 62, '#6a4a3c');
  doorWithAwning(paint);
  for (let x = 108; x < 270; x += 6) {
    for (let y = 128; y < 136; y += 4) rect(paint, x, y, 5, 3, pick(TERRACE, x + y));
  }
  pot(paint, 186, 134);
  pot(paint, 112, 134, '#ffe14d');
}

export function chair(paint: Paint, x: number, y: number): void {
  rect(paint, x - 3, y - 9, 7, 6, '#2f6b52');
  rect(paint, x - 3, y - 3, 7, 2, '#224e3c');
  rect(paint, x - 3, y - 1, 1, 3, '#2f6b52');
  rect(paint, x + 3, y - 1, 1, 3, '#2f6b52');
}

/** The part of the pergola that people sit under. */
export const PERGOLA_ROOF: Box = [3, 122, 60, 17];

export function pergola(paint: Paint): void {
  rect(paint, 8, 150, 50, 24, '#d9cdb2');
  for (let i = 0; i < 40; i += 1) {
    rect(paint, 9 + noise(i) * 46, 151 + noise(i + 3) * 22, 2, 1, '#c3b594');
  }
  chair(paint, 24, 153);
  chair(paint, 41, 153);
  rect(paint, 15, 153, 35, 13, '#fff6dc');
  rect(paint, 15, 163, 35, 4, '#e8dcbc');
  for (let i = 0; i < 22; i += 1) {
    const color = pick(['#ff8f9f', '#ffd24a', '#7dbd62'], i);
    rect(paint, 16 + noise(i + 2) * 32, 154 + noise(i + 30) * 11, 2, 2, color);
  }
  chair(paint, 24, 173);
  chair(paint, 41, 173);
  [8, 55].forEach((x) => {
    rect(paint, x, 126, 3, 26, '#8a4a2b');
    rect(paint, x, 136, 3, 38, '#8a4a2b');
  });
  rect(paint, 3, 122, 60, 16, POST);
  for (let x = 5; x < 62; x += 5) rect(paint, x, 123, 4, 14, x % 2 ? '#e8cf8e' : '#dcbf78');
  rect(paint, 3, 137, 60, 2, '#5f2f19');
}

function gardenTable(paint: Paint, x: number, y: number): void {
  chair(paint, x - 7, y - 10);
  chair(paint, x + 7, y - 10);
  rect(paint, x - 14, y + 3, 30, 3, SHADOW);
  rect(paint, x - 15, y - 11, 30, 13, '#a9693a');
  rect(paint, x - 15, y - 11, 30, 10, '#d6945a');
  chair(paint, x - 7, y + 11);
  chair(paint, x + 7, y + 11);
}

export function barbecue(paint: Paint): void {
  rect(paint, 313, 84, 38, 4, SHADOW);
  stones(paint, [313, 62, 36, 23], 9);
  rect(paint, 318, 66, 26, 9, INK);
  rect(paint, 311, 60, 40, 3, '#d8cdb6');
  for (let row = 0; row < 16; row += 1) {
    rect(paint, 314 + row, 59 - row, 34 - row * 2, 1, row % 4 === 3 ? '#6f2323' : '#9c3434');
  }
  rect(paint, 326, 33, 10, 12, '#9c3434');
  rect(paint, 326, 33, 3, 12, '#b94a45');
  rect(paint, 324, 31, 14, 3, '#6f2323');
  gardenTable(paint, 398, 66);
  gardenTable(paint, 434, 66);
  rect(paint, 390, 58, 6, 4, '#ffffff');
  rect(paint, 391, 59, 4, 2, '#ffd96b');
  rect(paint, 401, 57, 3, 6, '#4b9a4e');
  rect(paint, 429, 58, 7, 5, '#e2483f');
  rect(paint, 430, 58, 5, 2, '#69b862');
}

export function kettleGrill(paint: Paint): void {
  rect(paint, 133, 155, 18, 2, SHADOW);
  disc(paint, 142, 146, 9, '#4d5a55', 0.55);
  disc(paint, 142, 145, 8, '#73837b', 0.55);
  rect(paint, 141, 149, 2, 7, '#4d5a55');
  rect(paint, 138, 143, 4, 2, '#ffffff');
  rect(paint, 144, 145, 2, 2, '#ff8f43');
}
