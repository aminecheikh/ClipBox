import { randomBytes } from 'node:crypto';
import { test as base } from '@playwright/test';

/** Made-up addresses from the range that is kept free for examples. */
const newAddress = () => {
  const network = randomBytes(4).toString('hex');
  return `2001:db8:${network.slice(0, 4)}:${network.slice(4)}::1`;
};

/** The server limits sign-ins per address, so every test comes from a home of its own. */
export const test = base.extend({
  extraHTTPHeaders: async ({}, use) => use({ 'CF-Connecting-IP': newAddress() }),
});
