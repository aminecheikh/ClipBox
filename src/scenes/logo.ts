import { rect, SHADOW, type Paint } from './pixels.ts';

/** Room for all towels with their fringes and shadows. */
export const LOGO_WIDTH = 179;
export const LOGO_HEIGHT = 37;

const TOWEL_WIDTH = 22;
const TOWEL_HEIGHT = 31;
const TOWEL_GAP = 26;
const CREAM = '#fff6dc';
const LETTER_COLUMNS = 5;
const DOT = 3;

/** Each letter is seven rows of five. `down` hangs the towels a little unevenly. */
const TOWELS = [
  { color: '#ff6f91', down: 2, letter: '.###.#...##....#....#....#...#.###.' },
  { color: '#ffd24a', down: 4, letter: '#....#....#....#....#....#....#####' },
  { color: '#5bc8e8', down: 1, letter: '#####..#....#....#....#....#..#####' },
  { color: '#ff9f43', down: 3, letter: '####.#...##...#####.#....#....#....' },
  { color: '#9a7bd0', down: 2, letter: '####.#...##...#####.#...##...#####.' },
  { color: '#3fb59b', down: 4, letter: '.###.#...##...##...##...##...#.###.' },
  { color: '#ef5b5b', down: 1, letter: '#...##...#.#.#...#...#.#.#...##...#' },
] as const;

function towel(paint: Paint, x: number, y: number, color: string): void {
  rect(paint, x + 1, y + TOWEL_HEIGHT, TOWEL_WIDTH, 2, SHADOW);
  rect(paint, x, y, TOWEL_WIDTH, TOWEL_HEIGHT, color);
  rect(paint, x, y + 2, TOWEL_WIDTH, 2, CREAM);
  rect(paint, x, y + 27, TOWEL_WIDTH, 2, CREAM);
  for (let fringe = 0; fringe < TOWEL_WIDTH; fringe += 2) {
    rect(paint, x + fringe, y - 1, 1, 1, color);
    rect(paint, x + fringe, y + TOWEL_HEIGHT, 1, 1, color);
  }
}

/** The word CLIPBOX on seven beach towels. x and y are the top left corner. */
export function drawLogo(paint: Paint, x: number, y: number): void {
  TOWELS.forEach(({ color, down, letter }, i) => {
    const left = x + i * TOWEL_GAP;
    const top = y + down;
    towel(paint, left, top, color);
    Array.from(letter).forEach((dot, n) => {
      if (dot !== '#') return;
      const column = n % LETTER_COLUMNS;
      const row = Math.floor(n / LETTER_COLUMNS);
      rect(paint, left + 3 + column * DOT, top + 5 + row * DOT, DOT, DOT, CREAM);
    });
  });
}
