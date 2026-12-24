import { expect } from '@playwright/test';
import { takeInvite } from './invite.ts';
import { test } from './visitor.ts';

const SLOW_FONT_MS = 1_500;

test('test_font_when_it_arrives_late_moves_no_button', async ({ page }) => {
  await page.route(/\.woff2?$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, SLOW_FONT_MS));
    await route.continue();
  });
  const arrived = page.waitForResponse(/latin-400.*\.woff2$/);
  await page.goto((await takeInvite()).link);
  const button = page.getByRole('button', { name: "That's me" });
  const before = await button.boundingBox();
  await (await arrived).finished();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  expect(await button.boundingBox()).toEqual(before);
});
