import { expect, test, type Page, type Route } from '@playwright/test';
import { takeInvite } from './invite.ts';

const PASSWORD = 'the duck stole my towel';
const SMALL_PHONE = { width: 360, height: 640 };

const comeIn = (page: Page) => page.getByRole('button', { name: 'Come in' }).click();
const hello = (page: Page) => page.getByRole('heading', { name: 'Hello, Maya!' });

async function openLink(page: Page, link: string) {
  await page.goto(link);
  await page.getByRole('button', { name: "That's me" }).click();
}

async function join(page: Page) {
  const invited = await takeInvite();
  await openLink(page, invited.link);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Same password again').fill(PASSWORD);
  await comeIn(page);
  await expect(hello(page)).toBeVisible();
  return invited;
}

async function signIn(page: Page, email: string, password: string) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await comeIn(page);
}

test('test_join_when_link_is_new_signs_in_and_stays_signed_in', async ({ page }) => {
  await join(page);
  expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe('/');
  await page.reload();
  await expect(hello(page)).toBeVisible();
});

test('test_join_when_link_was_used_says_it_is_worn_out', async ({ page }) => {
  const { link } = await join(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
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
  await expect(hello(page)).toBeVisible();
});

test('test_join_when_signed_in_person_is_someone_else_signs_out_and_explains', async ({ page }) => {
  const { link } = await join(page);
  await reopen(page, link);
  await page.getByRole('button', { name: "That's not me" }).click();
  await expect(page.getByRole('alert')).toContainText('This link has worn out');
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});

test('test_join_when_signed_in_as_someone_else_still_asks_who_and_for_a_password', async ({
  page,
}) => {
  await join(page);
  const other = await takeInvite();
  await openLink(page, other.link);
  await expect(page.getByLabel('Email')).toHaveValue(other.email);
  await expect(page.getByRole('heading', { name: 'Pick a password' })).toBeVisible();
});

test('test_join_when_the_answer_gets_lost_works_on_the_next_try', async ({ page }) => {
  await openLink(page, (await takeInvite()).link);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Same password again').fill(PASSWORD);
  const loseTheAnswer = async (route: Route) => {
    await route.fetch();
    await route.abort();
  };
  await page.route('**/api/links/use', loseTheAnswer, { times: 1 });
  await comeIn(page);
  await expect(page.getByRole('alert')).toHaveText(
    'No connection. Check your internet and try again.',
  );
  await comeIn(page);
  await expect(hello(page)).toBeVisible();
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
  await expect(hello(page)).toBeVisible();
});

test('test_signIn_when_email_has_capitals_and_spaces_works', async ({ page }) => {
  const { email } = await join(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await signIn(page, ` ${email.replace('maya', 'Maya')} `, PASSWORD);
  await expect(hello(page)).toBeVisible();
});

test('test_signIn_when_password_is_wrong_says_so_and_keeps_the_email', async ({ page }) => {
  const { email } = await takeInvite();
  await page.goto('/');
  await signIn(page, email, PASSWORD);
  await expect(page.getByRole('alert')).toHaveText(
    "That email and password don't match. Check both, or ask for a new link.",
  );
  await expect(page.getByLabel('Email')).toHaveValue(email);
});

test('test_signIn_when_email_is_incomplete_points_at_the_email', async ({ page }) => {
  await page.goto('/');
  await signIn(page, 'maya@example', PASSWORD);
  await expect(page.getByRole('alert')).toHaveText(
    "That email doesn't look right. Check it and try again.",
  );
});

test('test_signIn_when_connection_drops_keeps_the_text_and_works_later', async ({
  page,
  context,
}) => {
  const { email } = await join(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await context.setOffline(true);
  await signIn(page, email, PASSWORD);
  await expect(page.getByRole('alert')).toHaveText(
    'No connection. Check your internet and try again.',
  );
  await expect(page.getByLabel('Email')).toHaveValue(email);
  await expect(page.getByLabel('Password')).toHaveValue(PASSWORD);
  await context.setOffline(false);
  await comeIn(page);
  await expect(hello(page)).toBeVisible();
});

test('test_pages_when_phone_is_small_do_not_scroll_sideways', async ({ page }) => {
  await page.setViewportSize(SMALL_PHONE);
  const expectToFit = async () =>
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await expectToFit();
  await page.goto((await takeInvite()).link);
  await expect(page.getByRole('heading', { name: 'Is that you, Maya?' })).toBeVisible();
  await expectToFit();
  await page.getByRole('button', { name: "That's me" }).click();
  await page.getByRole('button', { name: 'Suggest one' }).click();
  await expectToFit();
  await comeIn(page);
  await expect(hello(page)).toBeVisible();
  await expectToFit();
});
