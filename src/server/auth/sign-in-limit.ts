import type { MiddlewareHandler } from 'hono';
import { fail } from '../request-guard.ts';

/** The limiter in wrangler.jsonc counts per minute. */
const WAIT_SECONDS = 60;
const IPV6_GROUPS = 8;
const NETWORK_GROUPS = 4;

/** One home or phone gets a whole block of IPv6 addresses, so the first half counts as one visitor. */
export function networkOf(address: string): string {
  if (!address.includes(':')) return address;
  const [left = [], right] = address
    .split('::')
    .map((side) => side.split(':').filter((group) => group !== ''));
  const missing = right ? IPV6_GROUPS - left.length - right.length : 0;
  return [...left, ...Array<string>(missing).fill('0'), ...(right ?? [])]
    .slice(0, NETWORK_GROUPS)
    .join(':');
}

/**
 * Runs before anything is saved, so made-up emails cannot use up the daily database writes.
 * Cloudflare always sends the address. Without one the app runs on a computer at home.
 */
export const limitSignIns: MiddlewareHandler<{ Bindings: Env }> = async (c, next) => {
  const address = c.req.header('CF-Connecting-IP');
  if (!address) return next();
  const { success } = await c.env.SIGN_IN_LIMIT.limit({ key: networkOf(address) });
  return success ? next() : fail(c, 429, 'wait', { waitSeconds: WAIT_SECONDS });
};
