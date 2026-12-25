import { randomUUID } from 'node:crypto';
import { mkdtemp, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildCharacters } from '../../scripts/characters-sql.ts';
import { buildInvite } from '../../scripts/invite-sql.ts';
import { starterLook, type Look } from '../../src/shared/look.ts';
import type { Character, Person } from '../../src/shared/schemas.ts';
import { DATABASE_FOLDER, runSql, START_EMPTY } from './databases.ts';

/** Most tests skip the game. With a look of their own, people have to find themselves first. */
const INVITES = { starter: 80, own: 10 } as const;
const TAKEN = '.taken.json';

type Kind = keyof typeof INVITES;
export type Invited = { email: string; name: string; link: string; look: Look | null };
type Guest = {
  name?: string;
  role?: Person['role'];
  kind?: Kind;
  /** Their link was made two days ago. */
  isLate?: boolean;
};

const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

const freeEnding = (kind: Kind) => `.${kind}.free.json`;

/** Somebody with an account and a link, and the statements that make them. */
export async function newInvite(guest: Guest) {
  const { name = 'Maya', role = 'friend', kind = 'starter', isLate = false } = guest;
  const now = Date.now() - (isLate ? TWO_DAYS_MS : 0);
  const id = randomUUID();
  const email = `guest-${id}@example.test`;
  const { token, statements } = await buildInvite({ email, name, role, now });
  const look = kind === 'own' ? { ...starterLook(id), hair: `#${id.slice(0, 6)}` } : null;
  const invited: Invited = { email, name, link: `/join#${token}`, look };
  const dress = `UPDATE characters SET look = '${JSON.stringify(look)}'
    WHERE person_id = (SELECT id FROM people WHERE email = '${email}')`;
  return { kind, invited, statements: look ? [...statements, dress] : statements };
}

const newInvites = (kind: Kind) =>
  Promise.all(Array.from({ length: INVITES[kind] }, () => newInvite({ kind })));

const MADE_UP = join(import.meta.dirname, '../../scripts/made-up-characters.json');

export const readMadeUp = async () =>
  JSON.parse(await readFile(MADE_UP, 'utf8')) as {
    characters: Character[];
    words: { tub: string };
  };

/** Loads and invites everybody at once before the tests. */
export default async function inviteEverybody() {
  const folder = await mkdtemp(join(tmpdir(), 'clipbox-invites-'));
  const invites = [...(await newInvites('starter')), ...(await newInvites('own'))];
  await runSql(DATABASE_FOLDER, [
    ...START_EMPTY,
    ...buildCharacters(await readMadeUp(), Date.now()),
    ...invites.flatMap((invite) => invite.statements),
  ]);
  await Promise.all(
    invites.map(({ kind, invited }, i) =>
      writeFile(join(folder, `${i}${freeEnding(kind)}`), JSON.stringify(invited)),
    ),
  );
  process.env.CLIPBOX_INVITES = folder;
}

/** A file can only be renamed once, so no two tests get the same person. */
export async function takeInvite(kind: Kind = 'starter'): Promise<Invited> {
  const folder = process.env.CLIPBOX_INVITES ?? '';
  const ending = freeEnding(kind);
  const free = (await readdir(folder)).filter((file) => file.endsWith(ending));
  for (const file of free) {
    const taken = join(folder, file.replace(ending, TAKEN));
    const isMine = await rename(join(folder, file), taken).then(
      () => true,
      () => false,
    );
    if (isMine) return JSON.parse(await readFile(taken, 'utf8')) as Invited;
  }
  throw new Error('No invitations are left. Raise INVITES.');
}
