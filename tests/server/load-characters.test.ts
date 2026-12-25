import { env } from 'cloudflare:test';
import { expect, test } from 'vitest';
import { buildCharacters } from '../../scripts/characters-sql.ts';
import madeUp from '../../scripts/made-up-characters.json';
import { starterLook, type Look } from '../../src/shared/look.ts';
import { call, join } from './api.ts';
import { MAYA, rows } from './helpers.ts';

const NOW = 1_800_000_000_000;
const ID = '3f0c8a52-6c1d-4e7b-9a34-5b2d7c1e9f60';
const OTHER_ID = '9b7e1d04-2f5a-4c38-8d61-0a4c3e8b7f12';
const noor = { id: ID, name: 'Noor', look: starterLook('n'), lines: ['hi'] };
const zoe = { id: OTHER_ID, name: 'Zoë', look: starterLook('z'), lines: [] };

type Row = { id: string; name: string; look: string; lines: string; person_id: string | null };
const characters = () =>
  rows<Row>('SELECT id, name, look, lines, person_id FROM characters ORDER BY created_at, rowid');
const words = () => rows('SELECT place, words FROM scene_words');

const load = (file: unknown) =>
  env.DB.batch(buildCharacters(file, NOW).map((sql) => env.DB.prepare(sql)));

test('test_load_when_new_makes_characters_without_accounts_in_order', async () => {
  await load({ characters: [zoe, noor], words: { tub: 'SPLASH' } });
  const stored = (await characters()).map(({ look, lines, ...rest }) => ({
    ...rest,
    look: JSON.parse(look) as Look,
    lines: JSON.parse(lines) as string[],
  }));
  expect(stored).toEqual([zoe, noor].map((one) => ({ ...one, person_id: null })));
  expect(await words()).toEqual([{ place: 'tub', words: 'SPLASH' }]);
  expect(await rows('SELECT * FROM people')).toEqual([]);
});

test('test_load_when_repeated_updates_only_looks_and_the_sign', async () => {
  await load({ characters: [noor], words: { tub: 'SPLASH' } });
  const { cookie } = await join(MAYA);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM characters WHERE look IS NULL'),
    env.DB.prepare('UPDATE characters SET person_id = (SELECT id FROM people)'),
  ]);
  const profile = { name: 'Captain', lines: ['ahoy'] };
  await call('PATCH', '/me', { cookie, body: { id: ID, ...profile } });
  const look: Look = { ...noor.look, habit: 'climber' };
  await load({ characters: [{ ...noor, name: 'Nora', look }, zoe], words: { tub: 'BUBBLES' } });
  expect((await call('GET', '/villa', { cookie })).data).toEqual({
    me: { characterId: ID, role: 'friend' },
    characters: [{ id: ID, look, ...profile }, zoe],
    words: { tub: 'BUBBLES' },
  });
});

test('test_load_when_the_sign_is_gone_clears_it', async () => {
  await load({ characters: [], words: { tub: 'SPLASH' } });
  await load({ characters: [], words: {} });
  expect(await words()).toEqual([]);
});

test('test_load_when_text_has_quotes_stores_it_as_typed', async () => {
  const typed = { ...noor, name: `O'Duck"); --`, lines: [`it's; "fine" ?1`, `سلام\\'); 🦆`] };
  await load({ characters: [typed], words: {} });
  const [row] = await characters();
  expect([row?.name, JSON.parse(row?.lines ?? '')]).toEqual([typed.name, typed.lines]);
});

test.each([
  ['a broken look', [zoe, { ...noor, look: { ...noor.look, hair: 'red' } }], 'entry 2, look.hair'],
  ['an unknown field', [{ ...noor, email: 'x' }], 'entry 1'],
  ['two equal ids', [noor, zoe, { ...zoe, id: ID }], 'entry 3, id'],
  ['a wrong id', [{ ...noor, id: '7' }], 'entry 1, id'],
  ['a long line', [{ ...noor, lines: ['ok', 'x'.repeat(61)] }], 'entry 1, lines'],
  ['no name', [zoe, { ...noor, name: ' ' }], 'entry 2, name'],
])('test_buildCharacters_when_there_is_%s_says_where_but_not_who', (_name, list, place) => {
  let message = '';
  try {
    buildCharacters({ characters: list, words: {} }, NOW);
  } catch (error) {
    message = error instanceof Error ? error.message : '';
  }
  expect(message).toBe(`Nothing was loaded. Check ${place}.`);
});

test.each([
  [{ characters: [], words: { tub: 'ELEVENCHARS' } }, 'words.tub'],
  [{ characters: [], words: { tub: 'splash' } }, 'words.tub'],
  [{ characters: [], words: { pool: 'WET' } }, 'words'],
  [{ characters: Array.from({ length: 21 }, () => noor), words: {} }, 'characters'],
  [{ words: {} }, 'characters'],
  [null, 'the whole file'],
])('test_buildCharacters_when_given_%j_refuses', (file, place) => {
  expect(() => buildCharacters(file, NOW)).toThrow(`Nothing was loaded. Check ${place}.`);
});

test('test_madeUpCharacters_when_loaded_are_twelve_varied_ones', async () => {
  await load(madeUp);
  const looks = (await characters()).map(({ look }) => JSON.parse(look) as Look);
  expect(looks).toHaveLength(12);
  expect(looks.filter(({ habit }) => habit === 'climber')).toHaveLength(1);
  expect(looks.filter(({ habit }) => habit === 'shouter')).toHaveLength(1);
  expect(new Set(looks.map(({ style }) => style)).size).toBeGreaterThan(8);
});
