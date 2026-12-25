import { drawOutlined, gridOf } from './sprites.ts';

const LEFT = 7;
const TOP = 24;

const ROWS = [
  '.O.....K....',
  '.OD...KK....',
  '.OOODOKK....',
  '.OOOWOKK....',
  '.OGOWWGK....',
  '.OOWWWWK....',
  '.WWWPWWW....',
  '..WWWWWWO...',
  '.OWWWWWWWOK.',
  'OWWWWWWWWWOK',
  'OWWWWWWWWWKK',
  'DWWWWWWWWWK.',
  '.WW.WWWW.KK.',
] as const;

export const FUR = {
  orange: '#e8963c',
  brown: '#5a3c36',
  dark: '#4a3b46',
  white: '#fffaf0',
  eyes: '#8fb35a',
  nose: '#ff8f9f',
} as const;

const COLORS = new Map<string, string>([
  ['O', FUR.orange],
  ['D', FUR.brown],
  ['K', FUR.dark],
  ['W', FUR.white],
  ['G', FUR.eyes],
  ['P', FUR.nose],
]);

/** The villa cat, sitting, in a frame as large as a person's. The tail moves, so it is not here. */
export const catSprite = (): HTMLCanvasElement =>
  drawOutlined(gridOf((x, y) => COLORS.get(ROWS[y - TOP]?.[x - LEFT] ?? '') ?? null));
