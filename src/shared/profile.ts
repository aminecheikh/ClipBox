import { z } from 'zod';

export const NAME_LENGTH = 24;
export const LINE_LENGTH = 60;
export const MAX_LINES = 8;
/** The villa has a spot for this many. */
export const MAX_CHARACTERS = 20;

/** Control signs and marks that turn text around. The joiners inside emoji and Persian words stay. */
const INVISIBLE = /[\p{Cc}\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069]/gu;

const clean = (text: string) => text.replace(/\s+/g, ' ').replace(INVISIBLE, '').trim();

/** Counts what people see as one sign more fairly than .length, which counts most emoji twice. */
export const lengthOf = (text: string): number => Array.from(text).length;

const name = z
  .string()
  .transform(clean)
  .refine((text) => text !== '' && lengthOf(text) <= NAME_LENGTH);

const lines = z
  .array(z.string().transform(clean))
  .transform((all) => all.filter((line) => line !== ''))
  .refine((all) => all.length <= MAX_LINES && all.every((line) => lengthOf(line) <= LINE_LENGTH));

export const profileInput = z.strictObject({ name, lines });

export type Profile = z.infer<typeof profileInput>;
