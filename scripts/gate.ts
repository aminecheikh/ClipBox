import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { deriveKey } from '../src/shared/key.ts';
import type { LinkAnswer } from '../src/shared/schemas.ts';

/** Stays below the limit of 10 sign-ins a minute in wrangler.jsonc. */
const SIGN_INS = 8;

type Answer = { status: number; milliseconds: number };

function createCaller(site: string) {
  return (path: string, body: object) =>
    fetch(`${site}/api${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: site },
      body: JSON.stringify(body),
    });
}

async function askForLink(): Promise<URL> {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return new URL((await terminal.question('Unused link of a made-up person: ')).trim());
  } finally {
    terminal.close();
  }
}

/** Joins with a password nobody knows, so the account is useless after this run. */
async function join(call: ReturnType<typeof createCaller>, token: string) {
  const invited = await call('/links/look', { token });
  if (!invited.ok) throw new Error(`The link does not work (${invited.status}).`);
  const answer = (await invited.json()) as LinkAnswer;
  if (!('invited' in answer)) throw new Error('Only use a person made with npm run invite.');
  const { email, characterId } = answer.invited;
  if (!email.endsWith('@example.test')) throw new Error('Only use a made-up @example.test person.');
  const key = await deriveKey(randomUUID(), email);
  const joined = await call('/links/use', { token, key, characterId });
  if (!joined.ok) throw new Error(`Joining failed (${joined.status}).`);
  return { email, key };
}

async function timeSignIn(call: ReturnType<typeof createCaller>, proof: object): Promise<Answer> {
  const start = performance.now();
  const { status } = await call('/session', proof);
  return { status, milliseconds: performance.now() - start };
}

async function main() {
  const link = await askForLink();
  const call = createCaller(link.origin);
  const proof = await join(call, link.hash.slice(1));
  const answers: Answer[] = [];
  for (let i = 0; i < SIGN_INS; i += 1) answers.push(await timeSignIn(call, proof));

  const statuses = answers.map(({ status }) => status);
  const counts = [...new Set(statuses)].map(
    (status) => `${statuses.filter((other) => other === status).length} x ${status}`,
  );
  const times = answers.map(({ milliseconds }) => milliseconds).sort((a, b) => a - b);
  const [middle, slowest] = [times[SIGN_INS / 2], times.at(-1)].map((ms) => ms?.toFixed(0));
  console.log(`\nAnswers: ${counts.join(', ')}. Middle ${middle} ms, slowest ${slowest} ms.`);
  if (statuses.some((status) => status !== 200)) throw new Error('The gate failed.');
  console.log('The gate passed.');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
