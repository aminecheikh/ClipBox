import { disc, INK, noise, rect, SHADOW, type Paint } from '../pixels.ts';
import type { Ball } from './games.ts';

type CarStyle = { x: number; y: number; body: string; light: string; extraHeight: number };

const WHITE = '#ffffff';
const DUCK = '#ffd24a';

export const CARS: Readonly<Record<'car1' | 'car2', CarStyle>> = {
  car1: { x: 90, y: 204, body: '#2f86d6', light: '#62aef0', extraHeight: 0 },
  car2: { x: 158, y: 212, body: '#6b6f82', light: '#8d92a6', extraHeight: 3 },
};

function faded(paint: Paint, strength: number, draw: () => void): void {
  paint.globalAlpha = strength;
  draw();
  paint.globalAlpha = 1;
}

/** Glitter on the pool and bubbles in the hot tub. */
export function water(paint: Paint, seconds: number): void {
  for (let i = 0; i < 60; i += 1) {
    if (Math.sin(seconds * 1.6 + i * 2.1) <= 0.1) continue;
    const [x, y] = [466 + noise(i) * 172, 143 + noise(i + 50) * 62];
    rect(paint, x, y, 3 + noise(i + 9) * 5, 1, i % 2 ? '#8ee9e8' : '#c9f8f4');
  }
  for (let i = 0; i < 16; i += 1) {
    const age = (seconds * 0.9 + noise(i)) % 1;
    const size = age > 0.6 ? 1 : 2;
    rect(paint, 332 + noise(i + 4) * 35, 196 - age * 11, size, size, WHITE);
  }
}

export function steam(paint: Paint, seconds: number): void {
  for (let i = 0; i < 5; i += 1) {
    const age = (seconds * 0.28 + i / 5) % 1;
    const x = 334 + i * 8 + Math.sin(seconds + i * 2) * 2;
    faded(paint, 0.4 * (1 - age), () => rect(paint, x, 176 - age * 14, 4, 3, WHITE));
  }
}

/** The fire, the sausages that hop now and then, and the smoke. */
export function barbecueFire(paint: Paint, seconds: number): void {
  rect(paint, 319, 71, 24, 3, Math.sin(seconds * 7) > 0 ? '#ff7a3d' : '#ff9f43');
  rect(paint, 319, 69, 24, 1, '#8b8794');
  [321, 327, 333, 338].forEach((x, i) => {
    const hop = Math.sin(seconds * 2 + i * 2.2) > 0.93 ? 3 : 0;
    rect(paint, x, 67 - hop, 4, 2, '#8f3d26');
  });
  for (let i = 0; i < 6; i += 1) {
    const age = (seconds * 0.4 + i / 6) % 1;
    const size = 3 + Math.round(age * 6);
    const x = 331 + Math.sin(seconds + i) * 3 + age * 10 - size / 2;
    faded(paint, 0.75 * (1 - age), () => rect(paint, x, 29 - age * 30, size, size, WHITE));
  }
}

export function parasol(paint: Paint, x: number, y: number): void {
  rect(paint, x + 14, y - 2, 2, 34, WHITE);
  rect(paint, x + 16, y - 2, 1, 34, '#c9c4d6');
  rect(paint, x - 18, y + 14, 34, 10, 'rgb(43 36 64 / .14)');
  for (let row = 0; row < 11; row += 1) {
    const half = 5 + row * 1.4;
    rect(paint, x - half, y - 6 + row, half * 2, 1, row > 8 ? '#dcd7e6' : '#fffdf5');
  }
  rect(paint, x, y - 6, 1, 10, '#dcd7e6');
}

export function volleyballNet(paint: Paint): void {
  rect(paint, 368, 131, 16, 2, SHADOW);
  rect(paint, 382, 80, 2, 25, '#7a5a48');
  for (let i = 0; i <= 26; i += 1) {
    const x = Math.round(382 - (i * 12) / 26);
    const y = 81 + i;
    rect(paint, x, y, 1, 10, i % 3 ? 'rgb(255 255 255 / .4)' : WHITE);
    [y, y + 5, y + 9].forEach((knot) => rect(paint, x, knot, 1, 1, WHITE));
  }
  rect(paint, 369, 106, 2, 27, '#8f6b56');
}

export function ball(
  paint: Paint,
  { x, y, floor }: Pick<Ball, 'x' | 'y' | 'floor'>,
  [color, stripe]: readonly [string, string],
): void {
  rect(paint, x - 2, floor - 1, 5, 1, 'rgb(20 60 90 / .3)');
  rect(paint, x - 3, y - 2, 7, 5, INK);
  rect(paint, x - 2, y - 3, 5, 7, INK);
  rect(paint, x - 2, y - 2, 5, 5, color);
  rect(paint, x - 2, y, 5, 1, stripe);
}

/** Drops around the place where somebody jumped in. `share` runs from 0 to 1. */
export function splash(paint: Paint, share: number): void {
  for (let i = 0; i < 14; i += 1) {
    const angle = (i / 14) * 6.28;
    const away = share * 20;
    const y = 198 + Math.sin(angle) * away * 0.4 - Math.sin(share * Math.PI) * 15;
    rect(paint, 628 + Math.cos(angle) * away, y, 2, 2, i % 2 ? WHITE : '#c9f8f4');
  }
}

/** The part of the rubber duck behind whoever sits on it. */
export function duckBack(paint: Paint, x: number, y: number): void {
  rect(paint, x - 11, y - 8, 22, 11, INK);
  rect(paint, x - 13, y - 6, 26, 7, INK);
  rect(paint, x - 10, y - 7, 20, 9, DUCK);
  rect(paint, x - 12, y - 5, 24, 5, DUCK);
  rect(paint, x - 10, y, 20, 2, '#f0b62f');
}

export function duckFront(paint: Paint, x: number, y: number): void {
  rect(paint, x - 10, y - 4, 20, 4, DUCK);
  rect(paint, x + 8, y - 15, 9, 10, INK);
  rect(paint, x + 9, y - 14, 7, 9, DUCK);
  rect(paint, x + 13, y - 12, 1, 2, INK);
  rect(paint, x + 16, y - 11, 4, 2, '#ff7a3d');
}

export function car(paint: Paint, { x, y, body, light, extraHeight }: CarStyle): void {
  const roof = y - 21 - extraHeight;
  rect(paint, x + 1, y - 1, 45, 4, SHADOW);
  rect(paint, x + 8, roof, 27, 10 + extraHeight, INK);
  rect(paint, x + 9, roof + 1, 25, 9 + extraHeight, body);
  rect(paint, x + 11, roof + 3, 10, 7, '#bfe6ee');
  rect(paint, x + 23, roof + 3, 9, 7, '#bfe6ee');
  rect(paint, x, y - 13, 46, 11, INK);
  rect(paint, x + 1, y - 12, 44, 9, body);
  rect(paint, x + 1, y - 12, 44, 2, light);
  rect(paint, x + 43, y - 10, 2, 3, '#ffe9a0');
  rect(paint, x + 1, y - 10, 2, 3, '#e2483f');
  [x + 10, x + 35].forEach((wheel) => {
    disc(paint, wheel, y - 2, 5, INK);
    disc(paint, wheel, y - 2, 2, '#cfcad8');
  });
}
