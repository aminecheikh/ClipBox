import { z } from 'zod';
import { lookSchema } from '../src/shared/look.ts';
import { MAX_CHARACTERS } from '../src/shared/limits.ts';
import { profileInput } from '../src/shared/profile.ts';
import { characterId } from '../src/shared/schemas.ts';
import { sqlText } from './text-sql.ts';

/** Ten big letters fit on the sign over the hot tub. */
const signWord = z.string().regex(/^[A-Z]{1,10}$/);

const characterFile = z.strictObject({
  characters: z
    .array(z.strictObject({ id: characterId, ...profileInput.shape, look: lookSchema }))
    .max(MAX_CHARACTERS)
    .superRefine((all, context) =>
      all.forEach(({ id }, i) => {
        const isRepeated = all.findIndex((other) => other.id === id) < i;
        if (isRepeated) context.addIssue({ code: 'custom', path: [i, 'id'] });
      }),
    ),
  words: z.strictObject({ tub: signWord.optional() }),
});

/** Says where the problem is, never what is there, because the real file is private. */
function placeOf(path: readonly PropertyKey[]): string {
  const [list, index, ...field] = path;
  if (list !== 'characters' || typeof index !== 'number') {
    return path.join('.') || 'the whole file';
  }
  return [`entry ${index + 1}`, field.join('.')].filter(Boolean).join(', ');
}

/** The first load decides names and lines. After that they belong to the website. */
export function buildCharacters(file: unknown, now: number): string[] {
  const { data, error } = characterFile.safeParse(file);
  if (!data) {
    throw new Error(`Nothing was loaded. Check ${placeOf(error.issues[0]?.path ?? [])}.`);
  }
  const { characters, words } = data;
  const sign = words.tub
    ? `INSERT INTO scene_words (place, words) VALUES ('tub', ${sqlText(words.tub)})
       ON CONFLICT (place) DO UPDATE SET words = excluded.words`
    : `DELETE FROM scene_words WHERE place = 'tub'`;
  return [
    ...characters.map(({ id, name, look, lines }) => {
      const values = [id, name, JSON.stringify(look), JSON.stringify(lines)].map(sqlText);
      return `INSERT INTO characters (id, name, look, lines, created_at)
       VALUES (${values.join(', ')}, ${now})
       ON CONFLICT (id) DO UPDATE SET look = excluded.look`;
    }),
    sign,
  ];
}
