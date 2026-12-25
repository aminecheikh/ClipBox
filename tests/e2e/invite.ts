import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { buildCharacters } from '../../scripts/characters-sql.ts';
import { buildInvite } from '../../scripts/invite-sql.ts';
import { starterLook, type Look } from '../../src/shared/look.ts';

/** Kept apart from the database that `npm run dev` uses. */
export const DATABASE_FOLDER = '.wrangler/e2e';

/** Most tests skip the game. With a look of their own, people have to find themselves first. */
const INVITES = { starter: 40, own: 10 } as const;
const TAKEN = '.taken.json';

type Kind = keyof typeof INVITES;
export type Invited = { email: string; link: string; look: Look | null };

const freeEnding = (kind: Kind) => `.${kind}.free.json`;

async function newInvite(kind: Kind) {
  const id = randomUUID();
  const email = `maya-${id}@example.test`;
  const person = { email, name: 'Maya', role: 'friend', now: Date.now() } as const;
  const { token, statements } = await buildInvite(person);
  const look = kind === 'own' ? { ...starterLook(id), hair: `#${id.slice(0, 6)}` } : null;
  const invited: Invited = { email, link: `/join#${token}`, look };
  const dress = `UPDATE characters SET look = '${JSON.stringify(look)}'
    WHERE person_id = (SELECT id FROM people WHERE email = '${email}')`;
  return { kind, invited, statements: look ? [...statements, dress] : statements };
}

const newInvites = (kind: Kind) =>
  Promise.all(Array.from({ length: INVITES[kind] }, () => newInvite(kind)));

export const MADE_UP = join(import.meta.dirname, '../../scripts/made-up-characters.json');

/** Leftovers of earlier runs would fill the villa. */
const START_EMPTY = ['DELETE FROM characters', 'DELETE FROM people'];

/** Loads and invites everybody at once before the tests. The local database refuses writes side by side. */
export default async function inviteEverybody() {
  const folder = await mkdtemp(join(tmpdir(), 'clipbox-invites-'));
  const invites = [...(await newInvites('starter')), ...(await newInvites('own'))];
  const statements = [
    ...START_EMPTY,
    ...buildCharacters(JSON.parse(await readFile(MADE_UP, 'utf8')), Date.now()),
    ...invites.flatMap((invite) => invite.statements),
  ];
  await promisify(execFile)('npx', [
    ...['wrangler', 'd1', 'execute', 'clipbox', '--local', '--persist-to', DATABASE_FOLDER],
    ...['--command', statements.join(';\n')],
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
