import type { Look } from '../../shared/look.ts';
import { shade } from '../pixels.ts';
import type { Part } from './parts.ts';

/** `back` is drawn behind the body and `front` over the face, both seen from the head's corner. */
type Hair = { back?: readonly Part[]; front: readonly Part[] };
type Dot = readonly [x: number, y: number];

const dots = (places: readonly Dot[], size: number, color: string): Part[] =>
  places.map(([x, y]) => [x, y, size, size, color]);

const short = (color: string): Hair => ({
  front: [
    [4, -1, 8, 1, color],
    [3, 0, 10, 2, color],
    [2, 1, 12, 2, color],
    [2, 3, 1, 3, color],
    [13, 3, 1, 3, color],
    [5, 0, 5, 1, shade(color, 1.25)],
  ],
});

const swept = (color: string): Hair => ({
  front: [
    [4, -1, 9, 1, color],
    [2, 0, 12, 3, color],
    [2, 3, 1, 3, color],
    [13, 3, 1, 3, color],
    [3, 3, 7, 1, color],
    [3, 4, 4, 1, color],
    [6, 0, 6, 1, shade(color, 1.25)],
    [4, 2, 5, 1, shade(color, 1.15)],
  ],
});

const quiff = (color: string): Hair => ({
  front: [
    [5, -3, 7, 1, color],
    [4, -2, 9, 2, color],
    [2, 0, 12, 2, color],
    [2, 2, 1, 3, shade(color, 0.8)],
    [13, 2, 1, 3, shade(color, 0.8)],
    [6, -2, 4, 1, shade(color, 1.25)],
    [4, 2, 2, 1, color],
    [9, 2, 3, 1, color],
  ],
});

const CURL_SHINE: Dot[] = [
  [4, -2],
  [8, -1],
  [11, -2],
  [3, 1],
  [6, 1],
  [12, 1],
];

const curls = (color: string): Hair => ({
  front: [
    [4, -3, 3, 1, color],
    [8, -3, 4, 1, color],
    [2, -2, 12, 2, color],
    [1, 0, 14, 3, color],
    [2, 3, 1, 3, color],
    [13, 3, 1, 3, color],
    [4, 3, 2, 1, color],
    [10, 3, 2, 1, color],
    ...dots(CURL_SHINE, 1, shade(color, 1.8)),
  ],
});

const mop = (color: string): Hair => ({
  back: [
    [2, 8, 1, 3, color],
    [13, 8, 1, 3, color],
  ],
  front: [
    [4, -2, 8, 1, color],
    [2, -1, 12, 2, color],
    [1, 1, 14, 3, color],
    [2, 4, 3, 1, color],
    [6, 4, 3, 1, color],
    [11, 4, 3, 1, color],
    [2, 5, 1, 2, color],
    [13, 5, 1, 2, color],
    [5, -1, 2, 1, shade(color, 1.6)],
    [9, 0, 2, 1, shade(color, 1.6)],
    [4, 2, 2, 1, shade(color, 1.6)],
    [10, 2, 1, 1, shade(color, 1.6)],
  ],
});

const straight = (color: string): Hair => ({
  back: [
    [1, 2, 14, 15, shade(color, 0.8)],
    [2, 17, 3, 1, color],
    [11, 17, 3, 1, color],
  ],
  front: [
    [3, -1, 10, 1, color],
    [2, 0, 12, 2, color],
    [1, 2, 3, 3, color],
    [12, 2, 3, 3, color],
    [1, 5, 2, 11, color],
    [13, 5, 2, 11, color],
    [4, 0, 5, 1, shade(color, 1.5)],
    [1, 7, 1, 5, shade(color, 1.4)],
  ],
});

const fringe = (color: string): Hair => ({
  back: [[1, 2, 14, 15, shade(color, 0.8)]],
  front: [
    [3, -1, 10, 1, color],
    [2, 0, 12, 3, color],
    [3, 3, 3, 2, color],
    [7, 3, 2, 1, color],
    [10, 3, 3, 2, color],
    [1, 2, 2, 14, color],
    [13, 2, 2, 14, color],
    [5, 0, 5, 1, shade(color, 1.6)],
    [1, 8, 1, 4, shade(color, 1.5)],
  ],
});

const waves = (color: string): Hair => ({
  back: [
    [1, 2, 14, 14, shade(color, 0.8)],
    [0, 6, 16, 4, shade(color, 0.8)],
    [0, 12, 16, 4, shade(color, 0.8)],
  ],
  front: [
    [3, -1, 10, 1, color],
    [2, 0, 12, 2, color],
    [1, 2, 3, 2, color],
    [11, 2, 4, 2, color],
    [1, 4, 2, 3, color],
    [0, 7, 2, 3, color],
    [1, 10, 2, 3, color],
    [0, 13, 2, 3, color],
    [13, 4, 2, 3, color],
    [14, 7, 2, 3, color],
    [13, 10, 2, 3, color],
    [14, 13, 2, 3, color],
    [4, 0, 5, 1, shade(color, 1.25)],
    [1, 5, 1, 2, shade(color, 1.25)],
    [14, 8, 1, 2, shade(color, 1.25)],
    [1, 11, 1, 2, shade(color, 1.25)],
  ],
});

const loose = (color: string): Required<Hair> => ({
  back: [
    [2, 2, 12, 9, shade(color, 0.8)],
    [1, 5, 14, 6, shade(color, 0.8)],
  ],
  front: [
    [4, -2, 7, 1, color],
    [3, -1, 10, 1, color],
    [2, 0, 12, 2, color],
    [2, 2, 5, 2, color],
    [11, 2, 3, 2, color],
    [1, 4, 2, 3, color],
    [2, 7, 1, 4, color],
    [13, 4, 2, 3, color],
    [13, 7, 1, 4, color],
    [5, -1, 5, 1, shade(color, 1.2)],
    [3, 2, 2, 1, shade(color, 1.2)],
  ],
});

const longLoose = (color: string): Hair => ({
  back: [[1, 4, 14, 14, shade(color, 0.8)]],
  front: [
    ...loose(color).front,
    [1, 7, 2, 10, color],
    [13, 7, 2, 10, color],
    [2, 17, 1, 1, color],
    [13, 17, 1, 1, color],
    [1, 9, 1, 5, shade(color, 1.2)],
  ],
});

const BIG_CURLS: Dot[] = [
  [-1, 5],
  [0, 8],
  [-1, 11],
  [0, 14],
  [14, 5],
  [13, 8],
  [14, 11],
  [13, 14],
];
const BIG_CURL_SHINE: Dot[] = [
  [4, -2],
  [8, -1],
  [12, 0],
  [2, 2],
  [13, 3],
  [0, 6],
  [1, 9],
  [0, 12],
  [15, 6],
  [14, 9],
  [15, 12],
];

const bigCurls = (color: string): Hair => ({
  back: [
    [0, 1, 16, 15, shade(color, 0.8)],
    [-1, 5, 18, 3, shade(color, 0.8)],
    [-1, 11, 18, 3, shade(color, 0.8)],
  ],
  front: [
    [4, -3, 3, 1, color],
    [9, -3, 3, 1, color],
    [2, -2, 12, 2, color],
    [1, 0, 14, 2, color],
    [0, 2, 4, 3, color],
    [12, 2, 4, 3, color],
    [6, 2, 2, 1, color],
    ...dots(BIG_CURLS, 3, color),
    ...dots(BIG_CURL_SHINE, 1, shade(color, 1.7)),
  ],
});

const pony = (color: string): Hair => ({
  back: [
    [14, 2, 3, 4, color],
    [15, 5, 3, 7, color],
    [15, 12, 2, 2, color],
  ],
  front: [
    [4, -1, 8, 1, color],
    [2, 0, 12, 2, color],
    [2, 2, 2, 2, color],
    [12, 2, 2, 2, color],
    [2, 4, 1, 2, color],
    [13, 4, 1, 2, color],
    [5, 0, 4, 1, shade(color, 1.5)],
    [16, 6, 1, 4, shade(color, 1.5)],
  ],
});

const CURLY_PONY_SHINE: Dot[] = [
  [5, 0],
  [9, 0],
  [16, 3],
  [17, 6],
  [15, 9],
  [17, 12],
];

const curlyPony = (color: string): Hair => ({
  back: [
    [14, 1, 4, 4, color],
    [15, 4, 4, 5, color],
    [14, 8, 4, 4, color],
    [15, 11, 4, 4, color],
    [15, 15, 2, 2, color],
  ],
  front: [
    [4, -1, 8, 1, color],
    [2, 0, 12, 2, color],
    [2, 2, 3, 2, color],
    [11, 2, 3, 2, color],
    [1, 3, 2, 3, color],
    [13, 3, 1, 3, color],
    [2, 6, 1, 2, color],
    ...dots(CURLY_PONY_SHINE, 1, shade(color, 1.8)),
  ],
});

export const HAIR: Record<Look['style'], (color: string) => Hair> = {
  short,
  swept,
  quiff,
  curls,
  mop,
  straight,
  fringe,
  waves,
  loose,
  longLoose,
  bigCurls,
  pony,
  curlyPony,
};
