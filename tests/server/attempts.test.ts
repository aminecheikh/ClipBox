import { env } from 'cloudflare:test';
import { expect, test } from 'vitest';
import { clearAttemptsStatement, reserveAttempt } from '../../src/server/auth/attempts.store.ts';
import { emailHash } from '../../src/server/auth/secrets.ts';
import { MAYA, rows } from './helpers.ts';

const DAY = 86_400_000;
const NOW = 1_800_000_000_000;
const ALLOWED = { allowed: true };

async function tryTimes(times: number, now: number) {
  const results = [];
  for (let i = 0; i < times; i += 1) results.push(await reserveAttempt(env.DB, MAYA, now));
  return results;
}

test('test_reserveAttempt_when_five_are_wrong_waits_one_minute', async () => {
  expect(await tryTimes(6, NOW)).toEqual([
    ...Array.from({ length: 5 }, () => ALLOWED),
    { allowed: false, waitSeconds: 60 },
  ]);
});

test('test_reserveAttempt_when_wrong_again_doubles_up_to_one_hour', async () => {
  await tryTimes(4, NOW);
  let now = NOW;
  const waits: number[] = [];
  for (let i = 0; i < 8; i += 1) {
    expect(await reserveAttempt(env.DB, MAYA, now)).toEqual(ALLOWED);
    const blocked = await reserveAttempt(env.DB, MAYA, now);
    const waitSeconds = blocked.allowed ? 0 : blocked.waitSeconds;
    waits.push(waitSeconds);
    now += waitSeconds * 1000;
  }
  expect(waits).toEqual([60, 120, 240, 480, 960, 1920, 3600, 3600]);
});

test('test_reserveAttempt_when_twenty_arrive_at_once_allows_five', async () => {
  const results = await Promise.all(
    Array.from({ length: 20 }, () => reserveAttempt(env.DB, MAYA, NOW)),
  );
  expect(results.filter(({ allowed }) => allowed)).toHaveLength(5);
});

test('test_reserveAttempt_when_last_try_was_a_day_ago_starts_over', async () => {
  await tryTimes(4, NOW);
  expect(await tryTimes(5, NOW + DAY + 1)).toEqual(Array.from({ length: 5 }, () => ALLOWED));
});

test('test_reserveAttempt_when_email_differs_counts_separately', async () => {
  await tryTimes(6, NOW);
  expect(await reserveAttempt(env.DB, 'noor@example.test', NOW)).toEqual(ALLOWED);
});

test('test_clearAttempts_when_called_allows_trying_again', async () => {
  await tryTimes(6, NOW);
  await clearAttemptsStatement(env.DB, await emailHash(MAYA)).run();
  expect(await reserveAttempt(env.DB, MAYA, NOW)).toEqual(ALLOWED);
});

test('test_reserveAttempt_when_called_stores_no_email', async () => {
  await tryTimes(1, NOW);
  expect(JSON.stringify(await rows('SELECT * FROM sign_in_attempts'))).not.toContain('maya');
});
