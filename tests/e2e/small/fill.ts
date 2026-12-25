import { test } from '@playwright/test';
import { buildCharacters } from '../../../scripts/characters-sql.ts';
import { runSql, SMALL_VILLAS, START_EMPTY } from '../databases.ts';
import { newInvite, readMadeUp, type Invited } from '../invite.ts';

type Guest = Parameters<typeof newInvite>[0];
type Changes = { hasSign?: boolean };

/** Empties this browser's own villa, then lets the made-up people and some invited guests in. */
export async function fillVilla<const Guests extends readonly Guest[]>(
  guests: Guests,
  { hasSign = true }: Changes = {},
): Promise<{ [Index in keyof Guests]: Invited }> {
  const { browserName } = test.info().project.use;
  const villa = SMALL_VILLAS.find((small) => small.browserName === browserName);
  if (!villa) throw new Error('This browser has no small villa');
  const { characters, words } = await readMadeUp();
  const invites = await Promise.all(guests.map(newInvite));
  await runSql(villa.folder, [
    ...START_EMPTY,
    ...buildCharacters({ characters, words: hasSign ? words : {} }, Date.now() - 1),
    ...invites.flatMap(({ statements }) => statements),
  ]);
  return invites.map(({ invited }) => invited) as { [Index in keyof Guests]: Invited };
}
