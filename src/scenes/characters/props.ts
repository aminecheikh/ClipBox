import type { Look } from '../../shared/look.ts';
import { INK, shade } from '../pixels.ts';
import type { Part } from './parts.ts';

type FacePart = Look['face'][number];

const LENS_SHINE = '#8f8aa8';
const MOUTH = '#c2475b';
const WHITE = '#ffffff';

const shades = (color = INK): Part[] => [
  [3, 5, 10, 1, color],
  [4, 5, 3, 3, color],
  [9, 5, 3, 3, color],
  [4, 6, 1, 1, LENS_SHINE],
  [9, 6, 1, 1, LENS_SHINE],
];

const glasses = (color = '#7a4a2a'): Part[] => [
  [4, 5, 3, 1, color],
  [9, 5, 3, 1, color],
  [3, 6, 1, 2, color],
  [7, 6, 2, 1, color],
  [12, 6, 1, 2, color],
  [4, 8, 2, 1, color],
  [10, 8, 2, 1, color],
];

const beard = (color: string): Part[] => [
  [3, 7, 1, 4, color],
  [12, 7, 1, 4, color],
  [4, 8, 8, 3, color],
  [5, 11, 6, 1, color],
  [6, 9, 4, 1, '#d9707a'],
];

const cap = (color = '#ef5b5b'): Part[] => [
  [4, -3, 8, 1, color],
  [3, -2, 10, 2, color],
  [2, 0, 12, 3, color],
  [1, 3, 14, 1, shade(color, 0.7)],
  [7, 0, 2, 2, WHITE],
  [4, -2, 4, 1, shade(color, 1.35)],
];

const hoops = (color = '#ffd24a'): Part[] => [
  [2, 9, 1, 2, color],
  [13, 9, 1, 2, color],
];

const pearls = (color = WHITE): Part[] => [
  [2, 8, 1, 1, color],
  [13, 8, 1, 1, color],
];

/** What somebody wears on their face. A beard has the colour of the hair unless it says otherwise. */
export function facePart({ part, color }: FacePart, hair: string): Part[] {
  switch (part) {
    case 'shades':
      return shades(color);
    case 'glasses':
      return glasses(color);
    case 'beard':
      return beard(color ?? hair);
    case 'cap':
      return cap(color);
    case 'hoops':
      return hoops(color);
    case 'pearls':
      return pearls(color);
  }
}

export const smile = (hasGrin: boolean): Part[] =>
  hasGrin
    ? [
        [6, 8, 4, 1, WHITE],
        [6, 9, 4, 1, MOUTH],
      ]
    : [[6, 9, 4, 1, MOUTH]];

export const SHOUT: readonly Part[] = [
  [5, 8, 6, 3, '#7a1f2c'],
  [6, 8, 4, 1, WHITE],
];

export const BLUSH: readonly Part[] = [
  [3, 8, 2, 1, '#ff8a7a'],
  [11, 8, 2, 1, '#ff8a7a'],
  [7, 7, 2, 1, '#ff9d8a'],
];

/** A raised arm of its own, so it takes the colours of whoever is drinking. */
export const bottle = (sleeve: string, skin: string): Part[] => [
  [13, 12, 2, 8, sleeve],
  [12, 9, 3, 4, skin],
  [9, 8, 4, 2, '#3f8a45'],
  [13, 7, 4, 4, '#4b9a4e'],
  [14, 8, 2, 2, '#fff6dc'],
];

export const PLATE: readonly Part[] = [
  [2, 16, 11, 1, '#5bc8e8'],
  [3, 17, 9, 1, '#3a93b8'],
  [4, 15, 7, 1, '#ffd96b'],
  [6, 14, 3, 1, '#e2483f'],
];

export const APRON: readonly Part[] = [
  [5, 14, 6, 7, WHITE],
  [5, 12, 1, 2, WHITE],
  [10, 12, 1, 2, WHITE],
  [7, 16, 2, 1, '#ff6f91'],
  [15, 9, 1, 10, '#8b8794'],
  [14, 7, 3, 3, '#5a5470'],
];

const PEEL = '#b97a22';

export const PINEAPPLE: readonly Part[] = [
  [6, -5, 5, 5, '#e8a93a'],
  [7, -4, 1, 1, PEEL],
  [9, -4, 1, 1, PEEL],
  [6, -3, 1, 1, PEEL],
  [8, -3, 1, 1, PEEL],
  [10, -3, 1, 1, PEEL],
  [7, -2, 1, 1, PEEL],
  [9, -2, 1, 1, PEEL],
  [6, -8, 1, 3, '#4b9a4e'],
  [8, -9, 1, 4, '#5fb35c'],
  [10, -8, 1, 3, '#4b9a4e'],
  [7, -6, 3, 1, '#3b7d3f'],
];
