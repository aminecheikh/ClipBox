import { z } from 'zod';
import { LINE_LENGTH, lengthOf, MAX_LINES, NAME_LENGTH, tidy } from './limits.ts';

const name = z
  .string()
  .transform(tidy)
  .refine((text) => text !== '' && lengthOf(text) <= NAME_LENGTH);

const lines = z
  .array(z.string().transform(tidy))
  .transform((all) => all.filter((line) => line !== ''))
  .refine((all) => all.length <= MAX_LINES && all.every((line) => lengthOf(line) <= LINE_LENGTH));

export const profileInput = z.strictObject({ name, lines });

export type Profile = z.infer<typeof profileInput>;
