import { LINE_LENGTH, lengthOf, MAX_LINES, NAME_LENGTH, tidy } from '../../shared/limits.ts';
import type { Profile } from '../../shared/profile.ts';

/** What the form holds: the name, and all lines in one text. */
export type ProfileText = { name: string; text: string };

const rowsOf = (text: string) => text.split('\n').map(tidy);

export const toProfile = ({ name, text }: ProfileText): Profile => ({
  name: tidy(name),
  lines: rowsOf(text).filter((line) => line !== ''),
});

export const toText = ({ name, lines }: Profile): ProfileText => ({ name, text: lines.join('\n') });

/** The same rules as the server's, in words. Null if everything fits. */
export function profileProblem(draft: ProfileText): string | null {
  const { name, lines } = toProfile(draft);
  if (!name) return 'Type a name or nickname first.';
  if (lengthOf(name) > NAME_LENGTH) {
    return `That name has ${lengthOf(name)} letters. ${NAME_LENGTH} is the most.`;
  }
  const rows = rowsOf(draft.text);
  const tooLong = rows.findIndex((line) => lengthOf(line) > LINE_LENGTH);
  if (tooLong !== -1) {
    const length = lengthOf(rows[tooLong] ?? '');
    return `Line ${tooLong + 1} has ${length} letters. ${LINE_LENGTH} is the most.`;
  }
  return lines.length > MAX_LINES
    ? `That's ${lines.length} lines. ${MAX_LINES} is the most.`
    : null;
}
