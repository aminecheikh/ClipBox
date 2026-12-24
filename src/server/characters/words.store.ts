import type { Villa } from '../../shared/schemas.ts';

export type WordsRow = { place: string; words: string };

export const wordsStatement = (db: D1Database): D1PreparedStatement =>
  db.prepare('SELECT place, words FROM scene_words');

export const toWords = (rows: WordsRow[]): Villa['words'] => ({
  tub: rows.find(({ place }) => place === 'tub')?.words ?? null,
});
