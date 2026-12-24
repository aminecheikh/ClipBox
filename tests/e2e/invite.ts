import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { buildInvite } from '../../scripts/invite-sql.ts';

/** Kept apart from the database that `npm run dev` uses. */
export const DATABASE_FOLDER = '.wrangler/e2e';

const INVITES = 40;
const FREE = '.free.json';
const TAKEN = '.taken.json';

export type Invited = { email: string; link: string };

async function newInvite() {
  const email = `maya-${randomUUID()}@example.test`;
  const person = { email, name: 'Maya', role: 'friend', now: Date.now() } as const;
  const { token, statements } = await buildInvite(person);
  return { invited: { email, link: `/join#${token}` } satisfies Invited, statements };
}

/** Invites everybody at once before the tests. The local database refuses writes side by side. */
export default async function inviteEverybody() {
  const folder = await mkdtemp(join(tmpdir(), 'clipbox-invites-'));
  const invites = await Promise.all(Array.from({ length: INVITES }, newInvite));
  await promisify(execFile)('npx', [
    ...['wrangler', 'd1', 'execute', 'clipbox', '--local', '--persist-to', DATABASE_FOLDER],
    ...['--command', invites.flatMap(({ statements }) => statements).join(';\n')],
  ]);
  await Promise.all(
    invites.map(({ invited }, i) =>
      writeFile(join(folder, `${i}${FREE}`), JSON.stringify(invited)),
    ),
  );
  process.env.CLIPBOX_INVITES = folder;
}

/** A file can only be renamed once, so no two tests get the same person. */
export async function takeInvite(): Promise<Invited> {
  const folder = process.env.CLIPBOX_INVITES ?? '';
  const free = (await readdir(folder)).filter((file) => file.endsWith(FREE));
  for (const file of free) {
    const taken = join(folder, file.replace(FREE, TAKEN));
    const isMine = await rename(join(folder, file), taken).then(
      () => true,
      () => false,
    );
    if (isMine) return JSON.parse(await readFile(taken, 'utf8')) as Invited;
  }
  throw new Error('No invitations are left. Raise INVITES.');
}
