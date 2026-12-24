import type { Look } from '../../shared/look.ts';
import { INK, layer, rect } from '../pixels.ts';
import { FRAME_HEIGHT, FRAME_WIDTH, partsOf, type Part, type Pose } from './parts.ts';

type Grid = ReadonlyArray<ReadonlyArray<string | null>>;

const NEIGHBOURS = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
] as const;

export const gridOf = (colorAt: (x: number, y: number) => string | null): Grid =>
  Array.from({ length: FRAME_HEIGHT }, (_row, y) =>
    Array.from({ length: FRAME_WIDTH }, (_column, x) => colorAt(x, y)),
  );

function covers([left, top, width, height]: Part, x: number, y: number): boolean {
  return x >= left && x < left + width && y >= top && y < top + height;
}

/** Draws a frame with a dark line around everything that has a colour. */
export function drawOutlined(grid: Grid): HTMLCanvasElement {
  const touches = (x: number, y: number) =>
    NEIGHBOURS.some(([right, down]) => grid[y + down]?.[x + right]);
  return layer(FRAME_WIDTH, FRAME_HEIGHT, (paint) => {
    grid.forEach((row, y) =>
      row.forEach((color, x) => {
        if (color || touches(x, y)) rect(paint, x, y, 1, 1, color ?? INK);
      }),
    );
  });
}

/** Somebody's drawings, 24 by 38 pixels. Each pose is drawn once, when it is first needed. */
export function createWardrobe(look: Look): (pose: Pose) => HTMLCanvasElement {
  const drawn = new Map<Pose, HTMLCanvasElement>();
  return (pose) => {
    const known = drawn.get(pose);
    if (known) return known;
    const parts = partsOf(look, pose);
    const sprite = drawOutlined(
      gridOf((x, y) => parts.filter((part) => covers(part, x, y)).at(-1)?.[4] ?? null),
    );
    drawn.set(pose, sprite);
    return sprite;
  };
}
