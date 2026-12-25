import { expect, type Page, type Route } from '@playwright/test';
import { takeInvite } from './invite.ts';
import {
  button,
  comeIn,
  expectFrontDoor,
  expectNoSidewaysScrolling,
  expectVilla,
  heading,
  join as joinWith,
  openLink,
  PASSWORD,
  pickPassword,
  signIn,
  signOut,
  skipTheGame,
  SMALL_PHONE,
} from './steps.ts';
import { test } from './visitor.ts';

const join = async (page: Page) => {
  const invited = await takeInvite();
  await joinWith(page, invited);
  return invited;
};

test('test_join_when_link_is_new_signs_in_and_stays_signed_in', async ({ page }) => {
  await join(page);
  expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe('/');
  await page.reload();
  await expectVilla(page);
});

test('test_join_when_link_was_used_says_it_is_worn_out', async ({ page }) => {
  const { link } = await join(page);
  await signOut(page);
  await page.goto('about:blank');
  await page.goto(link);
  await expect(page.getByRole('alert')).toHaveText(
    'This link has worn out. Ask whoever sent it for a new one.',
  );
});

async function reopen(page: Page, link: string) {
  await page.goto('about:blank');
  await page.goto(link);
  await expect(page.getByRole('heading', { name: "You're in as Maya" })).toBeVisible();
}

test('test_join_when_old_link_is_opened_again_says_who_is_signed_in', async ({ page }) => {
  const { link } = await join(page);
  await reopen(page, link);
  await page.getByRole('button', { name: 'Open ClipBox' }).click();
  await expectVilla(page);
});

test('test_join_when_signed_in_person_is_someone_else_signs_out_and_explains', async ({ page }) => {
  const { link } = await join(page);
  await reopen(page, link);
  await page.getByRole('button', { name: "That's not me" }).click();
  await expect(page.getByRole('alert')).toContainText('This link has worn out');
  await page.goto('/');
  await expectFrontDoor(page);
});

test('test_join_when_signed_in_as_someone_else_still_asks_who_and_for_a_password', async ({
  page,
}) => {
  await join(page);
  const other = await takeInvite();
  await openLink(page, other.link);
  await expect(page.getByLabel('Email')).toHaveValue(other.email);
  await expect(page.getByRole('heading', { name: 'There you are!' })).toBeVisible();
});

test('test_join_when_the_answer_gets_lost_works_on_the_next_try', async ({ page }) => {
  await openLink(page, (await takeInvite()).link);
  const loseTheAnswer = async (route: Route) => {
    await route.fetch();
    await route.abort();
  };
  await page.route('**/api/links/use', loseTheAnswer, { times: 1 });
  await pickPassword(page);
  await expect(page.getByRole('alert')).toHaveText(
    'No connection. Check your internet and try again.',
  );
  await comeIn(page);
  await expectVilla(page);
});

test('test_join_when_passwords_are_wrong_explains_and_keeps_the_text', async ({ page }) => {
  await openLink(page, (await takeInvite()).link);
  const password = page.getByLabel('Password', { exact: true });
  await password.fill('short');
  await comeIn(page);
  await expect(page.getByRole('alert')).toHaveText('Make it at least 12 characters.');
  await password.fill(PASSWORD);
  await comeIn(page);
  await expect(page.getByRole('alert')).toHaveText('The two passwords are different.');
  await expect(password).toHaveValue(PASSWORD);
});

test('test_join_when_password_is_suggested_signs_in', async ({ page }) => {
  await openLink(page, (await takeInvite()).link);
  await page.getByRole('button', { name: 'Suggest one' }).click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue(/^[a-z-]+( [a-z-]+){3}$/);
  await expect(page.getByText('Save this somewhere safe.')).toBeVisible();
  await comeIn(page);
  await expectVilla(page);
});

test('test_signIn_when_email_has_capitals_and_spaces_works', async ({ page }) => {
  const { email } = await join(page);
  await signOut(page);
  await skipTheGame(page);
  await signIn(page, ` ${email.replace('guest', 'Guest')} `);
  await expectVilla(page);
});

test('test_signIn_when_password_is_wrong_says_so_and_keeps_the_email', async ({ page }) => {
  const { email } = await takeInvite();
  await page.goto('/');
  await skipTheGame(page);
  await signIn(page, email);
  await expect(page.getByRole('alert')).toHaveText(
    "That email and password don't match. Check both, or ask for a new link.",
  );
  await expect(page.getByLabel('Email')).toHaveValue(email);
});

test('test_signIn_when_email_is_incomplete_points_at_the_email', async ({ page }) => {
  await page.goto('/');
  await skipTheGame(page);
  await signIn(page, 'maya@example');
  await expect(page.getByRole('alert')).toHaveText(
    "That email doesn't look right. Check it and try again.",
  );
});

test('test_signIn_when_connection_drops_keeps_the_text_and_works_later', async ({
  page,
  context,
}) => {
  const { email } = await join(page);
  await signOut(page);
  await skipTheGame(page);
  await context.setOffline(true);
  await signIn(page, email);
  await expect(page.getByRole('alert')).toHaveText(
    'No connection. Check your internet and try again.',
  );
  await expect(page.getByLabel('Email')).toHaveValue(email);
  await expect(page.getByLabel('Password')).toHaveValue(PASSWORD);
  await context.setOffline(false);
  await comeIn(page);
  await expectVilla(page);
});

test('test_pages_when_phone_is_small_do_not_scroll_sideways', async ({ page }) => {
  await page.setViewportSize(SMALL_PHONE);
  await page.goto('/');
  await expectFrontDoor(page);
  await expectNoSidewaysScrolling(page);
  await skipTheGame(page);
  await expect(heading(page, 'Welcome back')).toBeVisible();
  await expectNoSidewaysScrolling(page);
  await page.goto((await takeInvite()).link);
  await expect(heading(page, 'Is that you, Maya?')).toBeVisible();
  await expectNoSidewaysScrolling(page);
  await button(page, "That's me").click();
  await button(page, 'Suggest one').click();
  await expectNoSidewaysScrolling(page);
  await comeIn(page);
  await expectVilla(page);
  await expectNoSidewaysScrolling(page);
});

test('test_villa_when_there_are_too_many_people_always_has_room_for_me', async ({ page }) => {
  await join(page);
  await expect(button(page, 'Maya (you)')).toBeAttached();
  await button(page, "Who's here").click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Maya (you)' })).toHaveCount(1);
  await expect(page.getByText('having a nap inside').first()).toBeAttached();
});

test('test_join_when_the_connection_fails_does_not_call_the_link_used', async ({ page }) => {
  await join(page);
  const { link } = await takeInvite();
  await page.route('**/api/links/look', (route) => route.abort());
  await page.goto(link);
  await expect(page.getByRole('alert')).toHaveText(
    'No connection. Check your internet and try again.',
  );
  await expect(page.getByText('This link was used before')).toHaveCount(0);
});
