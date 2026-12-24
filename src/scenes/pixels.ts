export type Paint = CanvasRenderingContext2D;
export type Palette = readonly [string, ...string[]];

export const INK = '#2b2440';
export const SHADOW = 'rgb(43 36 64 / .22)';

/** A rectangle on whole pixels. */
export function rect(
  paint: Paint,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
): void {
  paint.fillStyle = color;
  paint.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

/** A filled circle made of rows. `squash` below 1 flattens it, for shadows and bowls. */
export function disc(
  paint: Paint,
  x: number,
  y: number,
  radius: number,
  color: string,
  squash = 1,
): void {
  for (let row = -radius; row <= radius; row += 1) {
    const half = Math.round(Math.sqrt(radius * radius - row * row));
    if (half) rect(paint, x - half, y + row * squash, half * 2, 1, color);
  }
}

/** The same `#rrggbb` colour, darker below 1 and lighter above it. */
export function shade(color: string, strength: number): string {
  const channels = [1, 3, 5].map((start) => {
    const value = Math.round(parseInt(color.slice(start, start + 2), 16) * strength);
    return Math.max(0, Math.min(255, value)).toString(16).padStart(2, '0');
  });
  return `#${channels.join('')}`;
}

/** Randomness that repeats: the same number always gives the same value from 0 to 1. */
export function noise(seed: number): number {
  const value = Math.sin(seed * 127.1 + 11.7) * 43_758.5453;
  return value - Math.floor(value);
}

export function pick(colors: Palette, seed: number): string {
  return colors[Math.floor(noise(seed) * colors.length)] ?? colors[0];
}

/** A canvas that is drawn once and copied from then on. */
export function layer(
  width: number,
  height: number,
  draw: (paint: Paint) => void,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const paint = canvas.getContext('2d');
  if (!paint) throw new Error('This browser cannot draw on a canvas');
  draw(paint);
  return canvas;
}
