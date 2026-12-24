import { applyD1Migrations, env, reset } from 'cloudflare:test';
import { expect, test } from 'vitest';
import { starterLook, type Look } from '../../src/shared/look.ts';
import { call, join } from './api.ts';
import { addCharacter, MAYA, rows } from './helpers.ts';

const anyId = expect.any(String) as string;

test.each(['/villa', '/me', '/friends'])('test_%s_when_signed_out_tells_nothing', async (path) => {
  await addCharacter('c1', 'Noor');
  const { status, data } = await call('GET', path);
  expect([status, data]).toEqual([401, { error: 'signed-out' }]);
});

test('test_villa_when_signed_in_shows_characters_without_an_account_too', async () => {
  await addCharacter('c1', 'Noor');
  await env.DB.prepare(`INSERT INTO scene_words VALUES ('tub', 'BUBBLES')`).run();
  const { cookie } = await join(MAYA);
  const { status, data } = await call('GET', '/villa', { cookie });
  expect(status).toBe(200);
  expect(data).toEqual({
    me: { characterId: anyId, role: 'friend' },
    characters: [
      { id: 'c1', name: 'Noor', lines: [], look: starterLook('c1') },
      { id: anyId, name: 'Maya', lines: [], look: expect.any(Object) as Look },
    ],
    words: { tub: 'BUBBLES' },
  });
  const { me, characters } = data as { me: { characterId: string }; characters: { id: string }[] };
  expect(me.characterId).toBe(characters[1]?.id);
  expect(JSON.stringify(data)).not.toContain('example.test');
});

test('test_villa_when_nothing_is_painted_has_no_word', async () => {
  const { cookie } = await join();
  expect((await call('GET', '/villa', { cookie })).data).toMatchObject({ words: { tub: null } });
});

test('test_villa_when_a_look_is_saved_shows_it', async () => {
  const look = { ...starterLook('own'), habit: 'climber' } as const;
  await addCharacter('c1', 'Noor', look);
  const { cookie } = await join();
  expect((await call('GET', '/villa', { cookie })).data).toMatchObject({
    characters: [{ id: 'c1', look }, {}],
  });
});

test('test_villa_when_made_at_the_same_moment_keeps_the_order', async () => {
  for (const id of ['z', 'a', 'm']) await addCharacter(id, 'Noor');
  const { cookie } = await join();
  const { characters } = (await call('GET', '/villa', { cookie })).data as {
    characters: { id: string }[];
  };
  expect(characters.map(({ id }) => id)).toEqual(['z', 'a', 'm', anyId]);
});

test('test_migration_when_an_account_exists_already_gives_it_a_character', async () => {
  await reset();
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS.slice(0, 1));
  await env.DB.prepare(
    `INSERT INTO people (id, email, name, role, created_at) VALUES ('p1', ?, 'Maya', 'friend', 7)`,
  )
    .bind(MAYA)
    .run();
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  expect(await rows('SELECT name, look, lines, person_id, created_at FROM characters')).toEqual([
    { name: 'Maya', look: null, lines: '[]', person_id: 'p1', created_at: 7 },
  ]);
});
