import { execFile } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { parseArgs, promisify } from 'node:util';
import { NAME_LENGTH } from '../src/shared/limits.ts';
import { profileInput } from '../src/shared/profile.ts';
import { signInInput } from '../src/shared/schemas.ts';
import { buildInvite } from './invite-sql.ts';

const LOCAL_SITE = 'https://localhost:8787';

const { values: options } = parseArgs({
  options: { remote: { type: 'boolean', default: false } },
});

async function askForInvitation() {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const name = profileInput.shape.name.safeParse(await terminal.question('Name: '));
    if (!name.success) throw new Error(`A name needs 1 to ${NAME_LENGTH} letters.`);
    const email = signInInput.shape.email.safeParse(await terminal.question('Email: '));
    if (!email.success) throw new Error('That is not an email address.');
    const isOwner = /^y/i.test(await terminal.question('Is this the owner? (y/n) '));
    const site = options.remote
      ? await terminal.question('Site address (https://...): ')
      : LOCAL_SITE;
    const { origin, protocol } = new URL(site.trim());
    if (protocol !== 'https:') throw new Error('The site address must start with https://');
    return {
      name: name.data,
      email: email.data,
      role: isOwner ? 'owner' : 'friend',
      site: origin,
    } as const;
  } finally {
    terminal.close();
  }
}

async function main() {
  const { site, ...person } = await askForInvitation();
  const { token, statements } = await buildInvite({ ...person, now: Date.now() });
  const where = options.remote ? '--remote' : '--local';
  const sql = statements.join(';\n');
  await promisify(execFile)('npx', [
    'wrangler',
    'd1',
    'execute',
    'clipbox',
    where,
    '--command',
    sql,
  ]);
  console.log(
    `\nSend this to ${person.name}. It works once, for 24 hours:\n${site}/join#${token}\n`,
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
