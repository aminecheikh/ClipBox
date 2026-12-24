import { Hono } from 'hono';
import { profileInput } from '../../shared/profile.ts';
import { requireSession, type SignedInApp } from '../auth/routes.ts';
import { fail, readBody } from '../request-guard.ts';
import { readLooks, readMe, readVilla, saveMe } from './store.ts';

export const characterRoutes = new Hono<SignedInApp>()
  .get('/crew', async (c) => c.json({ looks: await readLooks(c.env.DB) }))
  .get('/villa', requireSession, async (c) => {
    const villa = await readVilla(c.env.DB, c.var.personId);
    return villa ? c.json(villa) : fail(c, 401, 'signed-out');
  })
  .get('/me', requireSession, async (c) => {
    const me = await readMe(c.env.DB, c.var.personId);
    return me ? c.json(me) : fail(c, 401, 'signed-out');
  })
  .patch('/me', requireSession, async (c) => {
    const profile = await readBody(c, profileInput);
    if (!profile) return fail(c, 400, 'bad-request');
    const me = await saveMe(c.env.DB, c.var.personId, profile);
    return me ? c.json(me) : fail(c, 401, 'signed-out');
  });
