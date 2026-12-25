import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { profileInput } from '../../shared/profile.ts';
import { accountInput, characterId, newFriendInput } from '../../shared/schemas.ts';
import { requireOwner, requireSession, type SignedInApp } from '../auth/routes.ts';
import { addCharacter, removeCharacter, saveCharacter } from '../characters/store.ts';
import { fail, readBody } from '../request-guard.ts';
import { giveAccount, listFriends, removeAccount, renewLink, type Refusal } from './accounts.ts';

const STATUS = { 'not-found': 404, 'has-account': 409, forbidden: 403 } as const;

const refuse = (c: Context, refusal: Refusal) => fail(c, STATUS[refusal], refusal);

const checkId: MiddlewareHandler<SignedInApp> = async (c, next) =>
  characterId.safeParse(c.req.param('id')).success ? next() : fail(c, 400, 'bad-request');

/** For the owner only. The id is always the one of a character, never of an account. */
export const friendRoutes = new Hono<SignedInApp>()
  .use(requireSession, requireOwner)
  .use('/:id/*', checkId)
  .get('/', async (c) => c.json({ friends: await listFriends(c.env.DB, Date.now()) }))
  .post('/', async (c) => {
    const input = await readBody(c, newFriendInput);
    if (!input) return fail(c, 400, 'bad-request');
    const id = await addCharacter(c.env.DB, input.name, Date.now());
    return id ? c.json({ id }, 201) : fail(c, 409, 'full');
  })
  .patch('/:id', async (c) => {
    const profile = await readBody(c, profileInput);
    if (!profile) return fail(c, 400, 'bad-request');
    const character = await saveCharacter(c.env.DB, c.req.param('id'), profile);
    return character ? c.json(character) : fail(c, 404, 'not-found');
  })
  .delete('/:id', async (c) => {
    const refusal = await removeCharacter(c.env.DB, c.req.param('id'));
    return refusal ? refuse(c, refusal) : c.body(null, 204);
  })
  .post('/:id/account', async (c) => {
    const input = await readBody(c, accountInput);
    if (!input) return fail(c, 400, 'bad-request');
    const given = await giveAccount(c.env.DB, c.req.param('id'), input, Date.now());
    if (typeof given === 'string') return refuse(c, given);
    return c.json(given, 'token' in given && given.token ? 201 : 200);
  })
  .delete('/:id/account', async (c) => {
    const refusal = await removeAccount(c.env.DB, c.req.param('id'));
    return refusal ? refuse(c, refusal) : c.body(null, 204);
  })
  .post('/:id/link', async (c) => {
    const made = await renewLink(c.env.DB, c.req.param('id'), Date.now());
    return typeof made === 'string' ? refuse(c, made) : c.json(made, 201);
  });
