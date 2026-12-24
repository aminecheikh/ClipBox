import { z } from 'zod';

const color = z.string().regex(/^#[0-9a-f]{6}$/);
const MAX_MARKS = 24;
const MAX_FACE_PARTS = 4;

const HAIR_STYLES = [
  ...(['short', 'swept', 'quiff', 'curls', 'mop', 'straight', 'fringe'] as const),
  ...(['waves', 'loose', 'longLoose', 'bigCurls', 'pony', 'curlyPony'] as const),
] as const;

/** x, y, width, height and colour of a small rectangle, seen from the top left of the head. */
const position = z.int().min(-9).max(24);
const size = z.int().min(1).max(24);
const marks = z.array(z.tuple([position, position, size, size, color])).max(MAX_MARKS);

export const lookSchema = z.strictObject({
  style: z.enum(HAIR_STYLES),
  hair: color,
  skin: color,
  top: color,
  pants: color,
  shoes: color.optional(),
  jacket: color.optional(),
  /** What they wear in the water instead of the top. Skin if missing. */
  swim: color.optional(),
  leg: z.int().min(4).max(8),
  sleeve: z.enum(['none', 'tee', 'long']),
  cut: z.enum(['jeans', 'wide', 'shorts']),
  open: z.boolean().optional(),
  grin: z.boolean().optional(),
  face: z
    .array(
      z.strictObject({
        part: z.enum(['shades', 'glasses', 'beard', 'cap', 'hoops', 'pearls']),
        color: color.optional(),
      }),
    )
    .max(MAX_FACE_PARTS),
  /** On the clothes, so they come off in the water. */
  marks,
  /** On the face, so they stay in the water. */
  faceMarks: marks,
  habit: z.enum(['climber', 'shouter']).optional(),
});

export type Look = z.infer<typeof lookSchema>;

const HAIR = ['#1f1a22', '#3a2621', '#6b4330', '#80583a', '#9c6d42', '#d6a962', '#b5532f'] as const;
const SKIN = ['#f6d0b2', '#f0c09b', '#dfa67c', '#c98f66', '#a36a45', '#7a4a30'] as const;
const CLOTHES = [
  '#ff6f91',
  '#ffd24a',
  '#5bc8e8',
  '#ff9f43',
  '#9a7bd0',
  '#3fb59b',
  '#ef5b5b',
] as const;
const PANTS = ['#7fa6cc', '#4a719c', '#40363a', '#b9a98a', '#2f6b52'] as const;
const SLEEVES = ['none', 'tee', 'long'] as const;
const CUTS = ['jeans', 'wide', 'shorts'] as const;
const SHORTEST_LEG = 5;
const LEG_LENGTHS = 3;

/** FNV-1a, so the same seed always gives the same numbers in every browser and on the server. */
function hash(text: string): number {
  return Array.from(text).reduce(
    (sum, sign) => Math.imul(sum ^ (sign.codePointAt(0) ?? 0), 16_777_619) >>> 0,
    2_166_136_261,
  );
}

/** What somebody looks like until they get a character of their own. */
export function starterLook(seed: string): Look {
  const number = (part: string, limit: number) => hash(`${part}|${seed}|${part}`) % limit;
  const pick = <T>(part: string, list: readonly [T, ...T[]]): T =>
    list[number(part, list.length)] ?? list[0];
  return {
    style: pick('style', HAIR_STYLES),
    hair: pick('hair', HAIR),
    skin: pick('skin', SKIN),
    top: pick('top', CLOTHES),
    swim: pick('swim', CLOTHES),
    pants: pick('pants', PANTS),
    leg: SHORTEST_LEG + number('leg', LEG_LENGTHS),
    sleeve: pick('sleeve', SLEEVES),
    cut: pick('cut', CUTS),
    grin: number('grin', 2) === 1,
    face: [],
    marks: [],
    faceMarks: [],
  };
}
