/** Treats letters that differ only in case or accents as the same, in any script. */
const letters = new Intl.Collator('en', { sensitivity: 'base' });
const signs = new Intl.Segmenter('en', { granularity: 'grapheme' });

/** Spaces, and signs nobody can see, such as the direction marks some keyboards add. */
const UNSEEN = /[\s\p{C}]/gu;

const isSame = (a: string, b: string) => letters.compare(a, b) === 0;

/** Forgiving, because friends type their own name quickly. The first word of the name is enough. */
export function isSameName(typed: string, name: string): boolean {
  const [firstWord = ''] = name.trim().split(/\s+/);
  const [given, full, first] = [typed, name, firstWord].map((text) => text.replace(UNSEEN, ''));
  if (!given || isSame(given, '')) return false;
  return isSame(given, full ?? '') || isSame(given, first ?? '');
}

/** The first letter as people see it, so an emoji made of several signs stays whole. */
export const firstLetter = (name: string): string =>
  signs.segment(name)[Symbol.iterator]().next().value?.segment ?? '';
