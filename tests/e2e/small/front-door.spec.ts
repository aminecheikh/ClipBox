import { expect, type Page } from '@playwright/test';
import { readMadeUp } from '../invite.ts';
import {
  button,
  characters,
  expectNoSidewaysScrolling,
  expectVilla,
  heading,
  join,
  openFrontDoor,
  sayName,
  signIn,
  signOut,
  SMALL_PHONE,
  tapCharacter,
} from '../steps.ts';
import { fillVilla } from './fill.ts';
import { test } from '../visitor.ts';

const MAYA = { kind: 'own' } as const;

/** Joins by the link of somebody with a look of their own and signs out again. */
async function joinAndLeave(page: Page) {
  const [starter, own] = await fillVilla([{ name: 'Noor' }, MAYA]);
  await join(page, starter);
  await signOut(page);
  return { email: starter.email, other: own.look };
}

test('test_frontDoor_when_visitor_comes_tells_no_secrets', async ({ page }) => {
  await fillVilla([MAYA]);
  const answers: Promise<string>[] = [];
  const files: string[] = [];
  page.on('response', (response) => {
    const { pathname } = new URL(response.url());
    files.push(pathname);
    if (pathname.startsWith('/api')) answers.push(response.text());
  });
  await openFrontDoor(page);
  await expect(page.getByRole('img', { name: 'ClipBox' })).toBeVisible();
  await expect(characters(page)).toHaveCount(13);
  const seen = [await page.content(), ...(await Promise.all(answers))].join('\n');
  const { characters: madeUp, words } = await readMadeUp();
  const secrets = madeUp.flatMap(({ id, name, lines }) => [id, name, ...lines]);
  for (const secret of ['Maya', 'example.test', words.tub, ...secrets]) {
    expect(seen).not.toContain(secret);
  }
  expect(files.filter((file) => /villa/i.test(file))).toEqual([]);
});

test('test_frontDoor_when_any_name_is_typed_asks_for_the_password_and_nothing_else', async ({
  page,
}) => {
  await fillVilla([MAYA]);
  await openFrontDoor(page);
  const asked: string[] = [];
  page.on('request', (request) => asked.push(request.url()));
  await tapCharacter(page, 3);
  await sayName(page, 'Captain Nobody');
  await expect(heading(page, 'Hi Captain Nobody! Prove it.')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveText('');
  await expect(page.getByLabel('Email')).toBeVisible();
  expect(asked.filter((url) => url.includes('/api/'))).toEqual([]);
});

test('test_signIn_when_another_character_was_tapped_is_only_mentioned_in_the_villa', async ({
  page,
}) => {
  const { email, other } = await joinAndLeave(page);
  await tapCharacter(page, await openFrontDoor(page, other));
  await sayName(page, 'Maya');
  await expect(heading(page, 'Hi Maya! Prove it.')).toBeVisible();
  const files: string[] = [];
  page.on('response', (response) => files.push(new URL(response.url()).pathname));
  await signIn(page, email);
  await expectVilla(page);
  await expect(page.getByRole('status')).toHaveText("Maya: Nice try, but you're not that one.");
  // The other test looks for these files in vain, so make sure they exist.
  expect(files.some((file) => /villa.*\.js$/i.test(file))).toBe(true);
});

test('test_frontDoor_when_only_the_keyboard_is_used_opens_and_closes_the_question', async ({
  page,
  browserName,
}) => {
  await fillVilla([MAYA]);
  await openFrontDoor(page);
  const third = button(page, 'Character 3');
  if (browserName === 'chromium') {
    // The heading has the focus. Safari only tabs to buttons if its owner wants that.
    for (let i = 0; i < 4; i += 1) await page.keyboard.press('Tab');
  } else {
    await third.focus();
  }
  await expect(third).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('And you are...?')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(third).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.type('Zoë');
  await page.keyboard.press('Enter');
  await expect(heading(page, 'Hi Zoë! Prove it.')).toBeFocused();
});

test('test_frontDoor_when_characters_cannot_be_loaded_opens_the_form', async ({ page }) => {
  await fillVilla([MAYA]);
  await page.route('**/api/crew', (route) => route.abort());
  await page.goto('/');
  await expect(heading(page, 'Welcome back')).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
});

test('test_frontDoor_when_characters_arrive_late_moves_no_button', async ({ page }) => {
  await fillVilla([MAYA]);
  await page.route('**/api/crew', async (route) => {
    await expect(button(page, 'Skip the game')).toBeVisible();
    await route.continue();
  });
  const early = page.waitForRequest('**/api/crew');
  await page.goto('/', { waitUntil: 'commit' });
  await early;
  const before = await button(page, 'Skip the game').boundingBox();
  await expect(characters(page)).toHaveCount(13);
  expect(await button(page, 'Skip the game').boundingBox()).toEqual(before);
});

test('test_frontDoor_when_phone_is_small_does_not_scroll_sideways', async ({ page }) => {
  await fillVilla([MAYA]);
  await page.setViewportSize(SMALL_PHONE);
  await openFrontDoor(page);
  await expectNoSidewaysScrolling(page);
  await tapCharacter(page, 1);
  await expectNoSidewaysScrolling(page);
  await sayName(page, 'W'.repeat(60));
  await expect(heading(page, 'Prove it.')).toBeVisible();
  await expectNoSidewaysScrolling(page);
  await button(page, 'Back to everyone').click();
  await expect(characters(page).first()).toBeVisible();
});
