import { INK, rect, type Paint } from '../pixels.ts';

/** Three by five pixels, and five wide where a letter cannot be told apart otherwise. */
const LETTERS: Readonly<Record<string, readonly string[]>> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'],
  F: ['###', '#..', '##.', '#..', '#..'],
  G: ['.##', '#..', '#.#', '#.#', '.##'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..#', '..#', '..#', '#.#', '.#.'],
  K: ['#.#', '#.#', '##.', '#.#', '#.#'],
  L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
  O: ['###', '#.#', '#.#', '#.#', '###'],
  P: ['##.', '#.#', '##.', '#..', '#..'],
  Q: ['###.', '#.#.', '#.#.', '###.', '..##'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'],
  V: ['#.#', '#.#', '#.#', '#.#', '.#.'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  Z: ['###', '..#', '.#.', '#..', '###'],
};
const LONGEST = 10;
const LETTER_STEP = 6;
const LETTER_WIDTH = 3;

/** Up to ten letters from A to Z, in one row around the middle. Other signs leave a gap. */
export function drawSignText(paint: Paint, text: string, middle: number, y: number): void {
  const letters = Array.from(text.toUpperCase()).slice(0, LONGEST);
  const width = letters.length * LETTER_STEP - (LETTER_STEP - LETTER_WIDTH);
  const left = Math.floor(middle - width / 2);
  letters.forEach((letter, i) =>
    LETTERS[letter]?.forEach((row, down) => {
      const x = left + i * LETTER_STEP - (row.length === 5 ? 1 : 0);
      Array.from(row).forEach((dot, across) => {
        if (dot === '#') rect(paint, x + across, y + down, 1, 1, INK);
      });
    }),
  );
}
