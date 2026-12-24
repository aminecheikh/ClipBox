import { Hono } from 'hono';
import { authRoutes } from './auth/routes.ts';
import { characterRoutes } from './characters/routes.ts';
import { friendRoutes } from './friends/routes.ts';
import { fail, requestGuard, smallBodiesOnly } from './request-guard.ts';

const app = new Hono<{ Bindings: Env }>().basePath('/api');

app.use(requestGuard, smallBodiesOnly);
app.get('/health', (c) => c.json({ ok: true }));
app.route('/', authRoutes);
app.route('/', characterRoutes);
app.route('/friends', friendRoutes);

app.notFound((c) => fail(c, 404, 'not-found'));
app.onError((error, c) => {
  console.error('Request failed', c.req.method, c.req.path, error.name);
  return fail(c, 500, 'server');
});

export default app;
