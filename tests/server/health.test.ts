import { SELF } from 'cloudflare:test';
import { expect, test } from 'vitest';

test('test_health_when_asked_returns_ok', async () => {
  const res = await SELF.fetch('https://clipbox.test/api/health');
  expect([res.status, await res.json()]).toEqual([200, { ok: true }]);
});

test('test_api_when_address_is_unknown_returns_404', async () => {
  const res = await SELF.fetch('https://clipbox.test/api/nope');
  expect([res.status, await res.json()]).toEqual([404, { error: 'not-found' }]);
});
