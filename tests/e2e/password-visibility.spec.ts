import { expect } from '@playwright/test';
import { takeInvite } from './invite.ts';
import {
  button,
  expectNoSidewaysScrolling,
  join,
  openLink,
  skipTheGame,
  SMALL_PHONE,
} from './steps.ts';
import { test } from './visitor.ts';

test('test_signIn_when_password_is_shown_can_be_read_and_hidden_again', async ({ page }) => {
  await page.setViewportSize(SMALL_PHONE);
  await page.goto('/');
  await skipTheGame(page);
  const password = page.getByLabel('Password');
  await password.fill('the duck');
  await expect(password).toHaveAttribute('type', 'password');
  await button(page, 'Show password').click();
  await expect(password).toHaveAttribute('type', 'text');
  await expect(password).toHaveValue('the duck');
  await expectNoSidewaysScrolling(page);
  await button(page, 'Hide password').click();
  await expect(password).toHaveAttribute('type', 'password');
});

test('test_changePassword_when_one_is_shown_the_other_stays_hidden', async ({ page }) => {
  await join(page, await takeInvite());
  await button(page, 'My character').click();
  await button(page, 'Change my password').click();
  const old = page.getByLabel('Your password now');
  const next = page.getByLabel('New password');
  await button(page, 'Show old password').click();
  await expect(old).toHaveAttribute('type', 'text');
  await expect(next).toHaveAttribute('type', 'password');
  await button(page, 'Hide old password').click();
  await button(page, 'Show new password').click();
  await expect(old).toHaveAttribute('type', 'password');
  await expect(next).toHaveAttribute('type', 'text');
  await expect(page.getByLabel('Same password again')).toHaveAttribute('type', 'text');
});

test('test_button_when_pressed_at_its_top_edge_still_works', async ({ page }) => {
  await openLink(page, (await takeInvite()).link);
  const toggle = button(page, 'Show password');
  await toggle.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  const box = await toggle.boundingBox();
  if (!box) throw new Error('The button is not on the page.');
  await page.mouse.move(box.x + box.width / 2, box.y + 1);
  await page.mouse.down();
  // The button has to move before the finger lifts, as it does for a person.
  await expect(toggle).toHaveCSS('translate', '0px 2px');
  await page.mouse.up();
  await expect(button(page, 'Hide password')).toBeVisible();
});
