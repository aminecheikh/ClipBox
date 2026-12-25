import { expect, type Browser, type Locator, type Page } from '@playwright/test';
import { MAX_CHARACTERS } from '../../../src/shared/limits.ts';
import type { Look } from '../../../src/shared/look.ts';
import { readMadeUp } from '../invite.ts';
import {
  button,
  expectFrontDoor,
  expectNoSidewaysScrolling,
  expectVilla,
  heading,
  join,
  openCrew,
  pickPassword,
  sayName,
  SMALL_PHONE,
  tapCharacter,
} from '../steps.ts';
import { test } from '../visitor.ts';
import { fillVilla } from './fill.ts';

const OLA = { name: 'Ola', role: 'owner' } as const;
const NEW_EMAIL = 'tove@example.test';

const row = (page: Page, name: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('heading', { name, exact: true }) });
const dialog = (page: Page) => page.getByRole('dialog');

async function openFriends(page: Page) {
  await button(page, 'Friends').click();
  await expect(heading(page, 'Friends')).toBeFocused();
  await expect(row(page, 'Ola')).toBeVisible();
}

async function invite(page: Page, name: string, email: string) {
  await button(page, `Invite ${name}`).click();
  await dialog(page).getByLabel('Email').fill(email);
  await button(page, 'Make a link').click();
}

const shownLink = (page: Page) => dialog(page).getByRole('textbox').inputValue();

async function openAnotherBrowser(browser: Browser) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  return context.newPage();
}

const lookOf = async (name: string): Promise<Look | null> =>
  (await readMadeUp()).characters.find((character) => character.name === name)?.look ?? null;

test('test_friends_when_opened_lists_everybody_and_how_far_they_are', async ({ page }) => {
  const [ola, noor] = await fillVilla([OLA, { name: 'Noor' }, { name: 'Late Lou', isLate: true }]);
  await join(page, ola);
  await openFriends(page);
  expect(new URL(page.url()).pathname).toBe('/friends');
  const { characters } = await readMadeUp();
  await expect(page.getByRole('listitem')).toHaveCount(characters.length + 3);
  await expect(row(page, 'Tove')).toContainText('No account yet');
  await expect(row(page, 'Noor')).toContainText('Has an open link');
  await expect(row(page, 'Noor')).toContainText(noor.email);
  await expect(row(page, 'Late Lou')).toContainText('Needs a new link');
  await expect(row(page, 'Ola')).toContainText('Joined');
  await expect(row(page, 'Ola').getByRole('button')).toHaveText(['Edit']);
  await expect(row(page, 'Tove').getByRole('button')).toHaveText(['Invite', 'Edit', 'Delete']);
  await expect(row(page, 'Noor').getByRole('button')).toHaveText([
    ...['New link', 'Edit', 'Remove account'],
  ]);
  await button(page, 'Back to the villa').click();
  await expectVilla(page);
});

test('test_friends_when_a_friend_opens_the_address_shows_the_villa', async ({ page }) => {
  const [, noor] = await fillVilla([OLA, { name: 'Noor' }]);
  await join(page, noor);
  await page.goto('/friends');
  await expectVilla(page);
  await expect(heading(page, 'Friends')).toHaveCount(0);
  await expect(button(page, 'Friends')).toHaveCount(0);
});

test('test_invite_when_sent_opens_as_that_character', async ({ page, browser, browserName }) => {
  // Without a window to look at, Chrome waits for somebody to allow it.
  if (browserName === 'chromium') await page.context().grantPermissions(['clipboard-write']);
  const [ola] = await fillVilla([OLA]);
  await join(page, ola);
  await openFriends(page);
  await invite(page, 'Tove', NEW_EMAIL);
  await expect(dialog(page)).toContainText(
    'Send this in a private chat. Whoever opens it first can take the account. It works once, for 24 hours.',
  );
  const link = await shownLink(page);
  expect(link).toMatch(/^https:\/\/localhost:\d+\/join#[\w-]{20,}$/);
  await button(page, 'Copy link').click();
  await expect(dialog(page).getByRole('status')).toHaveText('Copied!');
  await expect(button(page, 'Copied!')).toBeFocused();
  const token = link.split('#')[1] ?? '';
  const kept = await page.evaluate(() =>
    JSON.stringify([location.href, history.state, { ...localStorage }, { ...sessionStorage }]),
  );
  expect(kept).not.toContain(token);
  await button(page, 'Done').click();
  await expect(row(page, 'Tove')).toContainText('Has an open link');

  const other = await openAnotherBrowser(browser);
  const invited = { email: NEW_EMAIL, name: 'Tove', link, look: await lookOf('Tove') };
  await tapCharacter(other, await openCrew(other, invited));
  await sayName(other, 'Tove');
  await pickPassword(other);
  await expectVilla(other);
  await expect(button(other, 'Tove (you)')).toBeAttached();
  await other.context().close();
  await page.reload();
  await expect(row(page, 'Tove')).toContainText('Joined');
});

test('test_link_when_copying_is_not_allowed_is_selected_instead', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('Not allowed'));
  });
  const [ola] = await fillVilla([OLA, { name: 'Noor' }]);
  await join(page, ola);
  await openFriends(page);
  await button(page, 'New link for Noor').click();
  await button(page, 'Copy link').click();
  await expect(dialog(page).getByRole('status')).toContainText('The link is selected');
  const field = dialog(page).getByRole('textbox');
  const selected = await field.evaluate((input: HTMLInputElement) =>
    input.value.slice(input.selectionStart ?? 0, input.selectionEnd ?? 0),
  );
  expect(selected).toBe(await shownLink(page));
});

test('test_link_when_the_phone_can_share_gives_it_the_link', async ({ page }) => {
  await page.addInitScript(() => {
    const share = ({ url }: ShareData) => {
      document.title = url ?? '';
      return Promise.resolve();
    };
    Object.defineProperty(navigator, 'share', { value: share });
  });
  const [ola] = await fillVilla([OLA, { name: 'Noor' }]);
  await join(page, ola);
  await openFriends(page);
  await button(page, 'New link for Noor').click();
  await button(page, 'Share').click();
  await expect(page).toHaveTitle(await shownLink(page));
});

test('test_invite_when_the_email_is_wrong_says_so_and_keeps_it', async ({ page }) => {
  const [ola] = await fillVilla([OLA]);
  await join(page, ola);
  await openFriends(page);
  await invite(page, 'Tove', 'not an email');
  await expect(dialog(page).getByRole('alert')).toHaveText(
    "That email doesn't look right. Check it and try again.",
  );
  await expect(dialog(page).getByLabel('Email')).toHaveValue('not an email');
});

test('test_invite_when_the_owner_takes_a_character_moves_them', async ({ page }) => {
  const [ola] = await fillVilla([OLA]);
  await join(page, ola);
  await openFriends(page);
  await button(page, 'Edit Ola').click();
  await dialog(page).getByLabel('Lines, one on each line').fill('my towel');
  await button(page, 'Save').click();
  await expect(dialog(page)).toHaveCount(0);

  await invite(page, 'Tove', ola.email.toUpperCase());
  await expect(dialog(page)).toContainText('is Ola now');
  await expect(dialog(page)).toContainText('Ola is gone for good');
  await expect(dialog(page)).toContainText('my towel');
  await expect(button(page, 'Keep')).toBeFocused();
  await button(page, 'Keep').click();
  await expect(row(page, 'Ola')).toContainText('Joined');
  await expect(row(page, 'Tove')).toContainText('No account yet');

  await invite(page, 'Tove', ola.email);
  await button(page, 'Move').click();
  await expect(dialog(page)).toContainText('Done. Tove is their character now.');
  await button(page, 'Done').click();
  await expect(row(page, 'Tove')).toContainText('Joined');
  await expect(row(page, 'Tove').getByRole('button')).toHaveText(['Edit']);
  // It was only a stand-in without a look of its own.
  await expect(row(page, 'Ola')).toHaveCount(0);
  await button(page, 'Back to the villa').click();
  await expect(button(page, 'Tove (you)')).toBeAttached();
});

test('test_invite_when_the_window_is_closed_with_a_key_the_list_knows', async ({ page }) => {
  const [ola] = await fillVilla([OLA]);
  await join(page, ola);
  await openFriends(page);
  await invite(page, 'Tove', NEW_EMAIL);
  await expect(button(page, 'Copy link')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(row(page, 'Tove')).toContainText('Has an open link');
  await expect(row(page, 'Tove').getByRole('heading')).toBeFocused();
});

test('test_invite_when_the_answer_gets_lost_offers_a_new_link', async ({ page }) => {
  const [ola] = await fillVilla([OLA]);
  await join(page, ola);
  await openFriends(page);
  await page.route('**/account', async (route) => {
    await route.fetch();
    await route.abort();
  });
  await invite(page, 'Tove', NEW_EMAIL);
  await expect(dialog(page).getByRole('alert')).toContainText('No connection');
  await button(page, 'Not now').click();
  await button(page, 'New link for Tove').click();
  expect(await shownLink(page)).toContain('/join#');
});

test('test_newLink_when_made_replaces_the_old_one', async ({ page, browser }) => {
  const [ola, noor] = await fillVilla([OLA, { name: 'Noor' }]);
  await join(page, ola);
  await openFriends(page);
  await button(page, 'New link for Noor').click();
  const link = await shownLink(page);
  const other = await openAnotherBrowser(browser);
  await other.goto(noor.link);
  await expect(other.getByRole('alert')).toContainText('worn out');
  await join(other, { ...noor, link });
  await other.context().close();
});

test('test_removeAccount_when_sure_signs_them_out_and_keeps_the_character', async ({
  page,
  browser,
}) => {
  const [ola, noor] = await fillVilla([OLA, { name: 'Noor' }]);
  const other = await openAnotherBrowser(browser);
  await join(other, noor);
  await join(page, ola);
  await openFriends(page);
  await button(page, 'Remove account of Noor').click();
  await expect(dialog(page).getByRole('heading')).toHaveText("Remove Noor's account?");
  await expect(dialog(page)).toContainText("They can't sign in any more. The character stays.");
  await expect(button(page, 'Keep')).toBeFocused();
  await button(page, 'Remove').click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(row(page, 'Noor')).toContainText('No account yet');
  await expect(row(page, 'Noor').getByRole('heading')).toBeFocused();
  await other.reload();
  await expectFrontDoor(other);
  await other.context().close();
  await button(page, 'Back to the villa').click();
  await expect(button(page, 'Noor')).toBeAttached();
});

test('test_removeAccount_when_kept_changes_nothing', async ({ page, browser }) => {
  const [ola, noor] = await fillVilla([OLA, { name: 'Noor' }]);
  const other = await openAnotherBrowser(browser);
  await join(other, noor);
  await join(page, ola);
  await openFriends(page);
  await button(page, 'Remove account of Noor').click();
  await button(page, 'Keep').click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(button(page, 'Remove account of Noor')).toBeFocused();
  await page.reload();
  await expect(row(page, 'Noor')).toContainText('Joined');
  await other.reload();
  await expectVilla(other);
  await other.context().close();
});

test('test_character_when_added_edited_and_deleted_follows_along', async ({ page }) => {
  const [ola] = await fillVilla([OLA]);
  await join(page, ola);
  await openFriends(page);
  await button(page, 'Add someone new').click();
  await button(page, 'Add').click();
  await expect(dialog(page).getByRole('alert')).toHaveText('Type a name or nickname first.');
  await dialog(page).getByLabel('Name or nickname').fill('Wanda');
  await button(page, 'Add').click();
  await expect(row(page, 'Wanda')).toContainText('No account yet');
  await expect(page.getByRole('status')).toHaveText('Wanda is in the villa now.');

  await button(page, 'Edit Wanda').click();
  await dialog(page).getByLabel('Name or nickname').fill('Wonda');
  await dialog(page).getByLabel('Lines, one on each line').fill('CANNONBALL!!!');
  await button(page, 'Save').click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(row(page, 'Wonda')).toBeVisible();
  await button(page, 'Edit Wonda').click();
  await expect(dialog(page).getByLabel('Lines, one on each line')).toHaveValue('CANNONBALL!!!');
  await page.keyboard.press('Escape');

  await button(page, 'Delete Wonda').click();
  await expect(dialog(page)).toContainText('Delete Wonda?');
  await button(page, 'Keep').click();
  await expect(row(page, 'Wonda')).toBeVisible();
  await button(page, 'Delete Wonda').click();
  await dialog(page).getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(row(page, 'Wonda')).toHaveCount(0);
  await expect(heading(page, 'Friends')).toBeFocused();
});

test('test_addSomeone_when_the_villa_is_full_says_so', async ({ page }) => {
  const { characters } = await readMadeUp();
  const others = MAX_CHARACTERS - characters.length - 1;
  const [ola] = await fillVilla([OLA, ...Array.from({ length: others }, () => ({}))]);
  await join(page, ola);
  await openFriends(page);
  await button(page, 'Add someone new').click();
  await dialog(page).getByLabel('Name or nickname').fill('Wanda');
  await button(page, 'Add').click();
  await expect(dialog(page).getByRole('alert')).toHaveText(
    'The villa is full. Nobody else fits in for now.',
  );
});

/** Goes forward the way people without a mouse do. In Safari that takes the Alt key too. */
async function tabTo(page: Page, target: Locator) {
  const isSafari = page.context().browser()?.browserType().name() === 'webkit';
  for (let presses = 0; presses < 80; presses++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press(isSafari ? 'Alt+Tab' : 'Tab');
  }
  throw new Error(`The keyboard does not reach ${target.toString()}`);
}

test('test_friends_when_used_with_the_keyboard_alone_works', async ({ page }) => {
  const [ola] = await fillVilla([OLA]);
  await join(page, ola);
  const press = async (name: string) => {
    await tabTo(page, button(page, name));
    await page.keyboard.press('Enter');
  };
  await press('Friends');
  await expect(row(page, 'Tove')).toBeVisible();
  await press('Invite Tove');
  await expect(dialog(page).getByLabel('Email')).toBeFocused();
  await page.keyboard.type(NEW_EMAIL);
  await page.keyboard.press('Enter');
  await expect(button(page, 'Copy link')).toBeFocused();
  await press('Done');
  await expect(row(page, 'Tove').getByRole('heading')).toBeFocused();
  await press('Remove account of Tove');
  await expect(button(page, 'Keep')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Remove account of Tove')).toBeFocused();
  await page.keyboard.press('Enter');
  await press('Remove');
  await expect(row(page, 'Tove')).toContainText('No account yet');
  await press('Edit Tove');
  await expect(dialog(page).getByLabel('Name or nickname')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Edit Tove')).toBeFocused();
});

test('test_friends_when_names_are_long_stays_inside_a_small_screen', async ({ page }) => {
  await page.setViewportSize(SMALL_PHONE);
  const long = 'W'.repeat(24);
  const [ola] = await fillVilla([OLA, { name: long }]);
  await join(page, ola);
  await expectNoSidewaysScrolling(page);
  await openFriends(page);
  await expect(row(page, long)).toBeVisible();
  await expectNoSidewaysScrolling(page);
  await button(page, `Remove account of ${long}`).click();
  await expect(button(page, 'Keep')).toBeInViewport();
  await expectNoSidewaysScrolling(page);
});
