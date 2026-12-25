import { expect, type Browser, type Page } from '@playwright/test';
import { takeInvite } from './invite.ts';
import {
  button,
  comeIn,
  expectFrontDoor,
  expectNoSidewaysScrolling,
  expectVilla,
  heading,
  join,
  PASSWORD,
  signIn,
  skipTheGame,
  SMALL_PHONE,
} from './steps.ts';
import { test } from './visitor.ts';

const NEW_PASSWORD = 'the duck gave it back';

const nameField = (page: Page) => page.getByLabel('Name or nickname');
const linesField = (page: Page) => page.getByLabel('My lines, one on each line');
const problem = (page: Page) => page.locator('form').getByRole('alert');
const save = (page: Page) => button(page, 'Save').click();

async function openMyCharacter(page: Page) {
  const invited = await takeInvite();
  await join(page, invited);
  await button(page, 'My character').click();
  await expect(heading(page, 'My character')).toBeFocused();
  await expect(nameField(page)).toHaveValue('Maya');
  return invited;
}

async function saveAs(page: Page, name: string, lines: string) {
  await nameField(page).fill(name);
  await linesField(page).fill(lines);
  await save(page);
  await expect(page.getByRole('status')).toHaveText('Saved!');
}

const askMyself = async (page: Page, name: string) => {
  const me = button(page, `${name} (you)`);
  await me.focus();
  await me.press('Enter');
};

test('test_myCharacter_when_saved_shows_in_the_villa_and_after_a_reload', async ({ page }) => {
  await openMyCharacter(page);
  await saveAs(page, '  Captain  Maya ', 'ahoy\n\nLAND!!!');
  await expect(nameField(page)).toHaveValue('Captain Maya');
  await expect(linesField(page)).toHaveValue('ahoy\nLAND!!!');
  await button(page, 'Back to the villa').click();
  await expectVilla(page);
  await askMyself(page, 'Captain Maya');
  await expect(page.getByRole('status')).toHaveText('Captain Maya: ahoy');
  await page.goto('/me');
  await expect(nameField(page)).toHaveValue('Captain Maya');
  await expect(linesField(page)).toHaveValue('ahoy\nLAND!!!');
});

test('test_myCharacter_when_name_is_too_long_says_so_and_keeps_the_text', async ({ page }) => {
  await openMyCharacter(page);
  await nameField(page).fill('x'.repeat(25));
  await linesField(page).fill('still here');
  await save(page);
  await expect(problem(page)).toHaveText('That name has 25 letters. 24 is the most.');
  await expect(nameField(page)).toHaveValue('x'.repeat(25));
  await expect(linesField(page)).toHaveValue('still here');
  await nameField(page).fill('Mia');
  await save(page);
  await expect(page.getByRole('status')).toHaveText('Saved!');
  await expect(problem(page)).toHaveText('');
});

const isInsideTheScreen = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      const isWhole = element.scrollWidth <= element.clientWidth;
      return isWhole && left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight;
    });

for (const [kind, name, line] of [
  ['an_arabic_name', 'مايا بنت البحر الأزرق', 'من أخذ منشفتي؟ '.repeat(4).trim()],
  ['60_emoji', '🦆'.repeat(24), '🦆'.repeat(60)],
  ['one_word_of_60_letters', 'W'.repeat(24), 'W'.repeat(60)],
] as const) {
  test(`test_myCharacter_when_it_has_${kind}_stays_inside_a_small_screen`, async ({ page }) => {
    await page.setViewportSize(SMALL_PHONE);
    await openMyCharacter(page);
    await saveAs(page, name, line);
    await expectNoSidewaysScrolling(page);
    await button(page, 'Back to the villa').click();
    await expectVilla(page);
    await askMyself(page, name);
    await expect(page.locator('.bubble')).toContainText(name);
    await expect(page.locator('.bubble')).toContainText(line);
    await expect.poll(() => isInsideTheScreen(page, '.bubble')).toBe(true);
    await button(page, "Who's here").click();
    expect(await isInsideTheScreen(page, 'dialog')).toBe(true);
    await expectNoSidewaysScrolling(page);
  });
}

/** What happens when the session is over on the server or the cookie is gone. */
const endSession = (page: Page) => page.context().clearCookies();

test('test_myCharacter_when_session_ends_while_typing_keeps_the_text', async ({ page }) => {
  const { email } = await openMyCharacter(page);
  await nameField(page).fill('Half');
  await linesField(page).fill('a line I like');
  await endSession(page);
  await save(page);
  await expect(heading(page, 'You were signed out')).toBeVisible();
  await signIn(page.getByRole('dialog'), email);
  await expect(heading(page, 'You were signed out')).toHaveCount(0);
  expect(new URL(page.url()).pathname).toBe('/me');
  await expect(nameField(page)).toHaveValue('Half');
  await expect(linesField(page)).toHaveValue('a line I like');
  await save(page);
  await expect(page.getByRole('status')).toHaveText('Saved!');
});

test('test_myCharacter_when_somebody_else_signs_in_does_not_give_them_my_text', async ({
  page,
}) => {
  const { email } = await openMyCharacter(page);
  await saveAs(page, 'First', 'mine');
  await button(page, 'Sign out').click();
  await expectFrontDoor(page);
  await openMyCharacter(page);
  await linesField(page).fill('a secret of the second one');
  await endSession(page);
  await save(page);
  await signIn(page.getByRole('dialog'), email);
  await expect(nameField(page)).toHaveValue('First');
  await expect(linesField(page)).toHaveValue('mine');
});

test('test_myCharacter_when_loading_fails_can_be_tried_again', async ({ page }) => {
  await join(page, await takeInvite());
  await page.route('**/api/me', (route) => route.abort(), { times: 1 });
  await button(page, 'My character').click();
  await expect(page.getByRole('alert')).toHaveText(
    'No connection. Check your internet and try again.',
  );
  await button(page, 'Try again').click();
  await expect(nameField(page)).toHaveValue('Maya');
});

async function openElsewhere(browser: Browser, email: string) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await context.newPage();
  await page.goto('/');
  await skipTheGame(page);
  await signIn(page, email);
  await expectVilla(page);
  return page;
}

async function changePassword(page: Page, now: string, next: string) {
  await button(page, 'Change my password').click();
  await page.getByLabel('Your password now').fill(now);
  await page.getByLabel('New password').fill(next);
  await page.getByLabel('Same password again').fill(next);
  await button(page, 'Change it').click();
}

test('test_changePassword_when_done_signs_out_other_devices_only', async ({ page, browser }) => {
  const { email } = await openMyCharacter(page);
  const other = await openElsewhere(browser, email);
  await changePassword(page, PASSWORD, NEW_PASSWORD);
  await expect(page.getByText('Done. Your other devices are signed out.')).toBeVisible();
  await expect(button(page, 'Change my password')).toBeFocused();
  await page.reload();
  await expect(nameField(page)).toHaveValue('Maya');
  await other.reload();
  await expectFrontDoor(other);
  await skipTheGame(other);
  await signIn(other, email, PASSWORD);
  await expect(other.getByRole('alert')).toContainText("don't match");
  await other.getByLabel('Password').fill(NEW_PASSWORD);
  await comeIn(other);
  await expectVilla(other);
  await other.context().close();
});

test('test_changePassword_when_the_old_one_is_wrong_says_so_and_keeps_the_new_one', async ({
  page,
}) => {
  const { email } = await openMyCharacter(page);
  await changePassword(page, 'not this one at all', NEW_PASSWORD);
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveText(
    "That's not your password now. Check it and try again.",
  );
  await expect(page.getByLabel('New password')).toHaveValue(NEW_PASSWORD);
  await expect(page.getByLabel('Same password again')).toHaveValue(NEW_PASSWORD);
  // Password managers need it to update the right entry.
  await expect(page.locator('dialog input[autocomplete="username"]')).toHaveValue(email);
  await page.getByLabel('Your password now').fill(PASSWORD);
  await button(page, 'Change it').click();
  await expect(page.getByText('Done. Your other devices are signed out.')).toBeVisible();
});

test('test_changePassword_when_the_new_one_is_short_says_so', async ({ page }) => {
  await openMyCharacter(page);
  await changePassword(page, PASSWORD, 'short');
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveText(
    'Make it at least 12 characters.',
  );
});

test('test_myCharacter_when_typing_during_a_save_keeps_the_new_text', async ({ page }) => {
  await openMyCharacter(page);
  let answer = () => {};
  const isAnswered = new Promise<void>((resolve) => (answer = resolve));
  await page.route('**/api/me', async (route) => {
    const response = await route.fetch();
    await isAnswered;
    await route.fulfill({ response });
  });
  await linesField(page).fill('first');
  await save(page);
  await expect(button(page, 'Save')).toBeDisabled();
  await linesField(page).fill('first and a second thought');
  answer();
  await expect(button(page, 'Save')).toBeEnabled();
  await expect(linesField(page)).toHaveValue('first and a second thought');
  await expect(page.getByRole('status')).toHaveText('');
  await save(page);
  await expect(page.getByRole('status')).toHaveText('Saved!');
  await page.reload();
  await expect(linesField(page)).toHaveValue('first and a second thought');
});

test('test_myCharacter_when_somebody_else_joins_in_another_tab_keeps_both', async ({ page }) => {
  await openMyCharacter(page);
  const otherTab = await page.context().newPage();
  await openMyCharacter(otherTab);
  await saveAs(otherTab, 'Noor', 'who took my towel');
  await linesField(page).fill('written by Maya');
  await save(page);
  await expect(problem(page)).toContainText('This page is about another character now.');
  await expect(linesField(page)).toHaveValue('written by Maya');
  await otherTab.reload();
  await expect(nameField(otherTab)).toHaveValue('Noor');
  await expect(linesField(otherTab)).toHaveValue('who took my towel');
});
