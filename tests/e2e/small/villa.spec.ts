import { expect, type Locator, type Page } from '@playwright/test';
import { readMadeUp } from '../invite.ts';
import {
  button,
  expectNoSidewaysScrolling,
  expectVilla,
  heading,
  join,
  SMALL_PHONE,
} from '../steps.ts';
import { fillVilla } from './fill.ts';
import { test } from '../visitor.ts';

const bubble = (page: Page) => page.locator('.bubble');

async function openVilla(page: Page, changes?: Parameters<typeof fillVilla>[1]) {
  const [maya] = await fillVilla([{}], changes);
  await join(page, maya);
}

test('test_villa_when_joined_is_open_with_my_character', async ({ page }) => {
  await openVilla(page);
  expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe('/');
  await expect(heading(page, 'The villa')).toBeFocused();
  await expect(page.getByRole('status')).toHaveText('Maya: I made it!');
  await expect(button(page, 'Friends')).toHaveCount(0);
});

test('test_whoIsHere_when_opened_names_everybody_and_what_they_do', async ({ page }) => {
  await openVilla(page);
  await button(page, "Who's here").click();
  const { characters } = await readMadeUp();
  const people = page.getByRole('dialog').getByRole('listitem');
  await expect(people).toHaveCount(characters.length + 1);
  for (const { name } of characters) {
    await expect(people.filter({ hasText: name })).toHaveText(/ (is|are|in|on|up|the|a) |ing/);
  }
  await expect(people.filter({ hasText: 'Maya (you)' })).toHaveCount(1);
  await button(page, 'Close').click();
  await expect(button(page, "Who's here")).toBeFocused();
});

test('test_villa_when_loading_fails_can_be_tried_again', async ({ page }) => {
  await page.route('**/api/villa', (route) => route.abort(), { times: 1 });
  await openVilla(page);
  await expect(page.getByRole('alert')).toHaveText(
    'No connection. Check your internet and try again.',
  );
  await expect(page.locator('canvas.scene')).toBeVisible();
  await expect(button(page, 'Kofi')).toHaveCount(0);
  await button(page, 'Try again').click();
  await expect(button(page, 'Kofi')).toBeAttached();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('test_villa_when_people_arrive_late_moves_no_button', async ({ page }) => {
  let letThemIn = () => {};
  const wait = new Promise<void>((resolve) => (letThemIn = resolve));
  await page.route('**/api/villa', async (route) => {
    await wait;
    await route.continue();
  });
  await openVilla(page);
  const boxes = () =>
    Promise.all(["Who's here", 'My character'].map((name) => button(page, name).boundingBox()));
  const before = await boxes();
  letThemIn();
  await expect(button(page, 'Kofi')).toBeAttached();
  expect(await boxes()).toEqual(before);
});

/** Presses a character with the keyboard, because walking ones are hard to catch with a mouse. */
async function ask(character: Locator) {
  await character.focus();
  await character.press('Enter');
}

test('test_character_when_tapped_says_name_and_one_line_after_the_other', async ({ page }) => {
  await openVilla(page);
  const kofi = button(page, 'Kofi');
  await ask(kofi);
  await expect(page.getByRole('status')).toHaveText('Kofi: I brought two hats.');
  await expect(bubble(page)).toContainText('Kofi');
  await expect(bubble(page)).toContainText('I brought two hats.');
  await kofi.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Kofi: Nobody asked for the second one.');
});

/** Somebody else who is in sight, with nobody standing in front, and where to tap them. */
const findSomebody = (page: Page) =>
  page.locator('.person').evaluateAll((buttons) => {
    for (const button of buttons) {
      const { left, top, width, height } = button.getBoundingClientRect();
      const [x, y] = [left + width / 2, top + height / 2];
      const name = button.getAttribute('aria-label') ?? '';
      const isFree = document.elementFromPoint(x, y) === button;
      if (isFree && !/you|cat|tub/.test(name)) return { name, x, y };
    }
    throw new Error('Nobody is in sight');
  });

test('test_character_when_tapped_on_the_screen_answers', async ({ page }) => {
  // Nobody walks away before the tap.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openVilla(page);
  await expect(button(page, 'Kofi')).toBeAttached();
  const { name, x, y } = await findSomebody(page);
  await page.mouse.click(x, y);
  await expect(page.getByRole('status')).toHaveText(new RegExp(`^${name}`));
  await expect(bubble(page)).toContainText(name);
});

test('test_bubble_when_line_ends_in_three_marks_is_shouted_and_red_for_a_shouter', async ({
  page,
}) => {
  await openVilla(page);
  await ask(button(page, 'Bruno'));
  await expect(bubble(page)).toContainText('WHO TOOK MY SANDWICH!!!');
  await expect(bubble(page)).toHaveClass(/shouted/);
  await expect(bubble(page)).toHaveClass(/angry/);
  await ask(button(page, 'Bruno'));
  await expect(bubble(page)).toContainText('I am calm now.');
  await expect(bubble(page)).not.toHaveClass(/shouted|angry/);
});

test('test_bubble_when_nobody_taps_somebody_on_screen_talks_by_themselves', async ({ page }) => {
  await openVilla(page);
  await expect(page.getByRole('status')).toHaveText('Maya: I made it!');
  await expect(bubble(page)).not.toContainText('I made it!', { timeout: 12_000 });
  await expect(bubble(page)).toBeVisible();
  // Only answers are read out. The small talk would never stop.
  await expect(page.getByRole('status')).toHaveText('Maya: I made it!');
  const inside = await bubble(page).evaluate((element) => {
    const { left, right, top } = element.getBoundingClientRect();
    return left >= 0 && right <= window.innerWidth && top >= 0;
  });
  expect(inside).toBe(true);
});

test('test_hotTub_when_it_has_a_sign_shows_the_word_in_big_letters', async ({ page }) => {
  await openVilla(page);
  const { words } = await readMadeUp();
  const tub = button(page, 'The hot tub');
  await tub.focus();
  await tub.press('Enter');
  await expect(page.locator('.shout')).toBeVisible();
  await expect(page.getByRole('status')).toHaveText(`${words.tub}!`);
  await expect(page.locator('.shout')).toBeHidden();
});

test('test_hotTub_when_the_sign_is_blank_is_no_button', async ({ page }) => {
  await openVilla(page, { hasSign: false });
  await expect(button(page, 'Kofi')).toBeAttached();
  await expect(button(page, 'The hot tub')).toHaveCount(0);
});

const scrolledTo = (page: Page) =>
  page.locator('.villa-view').evaluate((element) => element.scrollLeft);

test('test_villa_when_on_a_phone_can_go_places_and_show_everything', async ({ page }) => {
  await openVilla(page);
  const travel = page.getByRole('button', { name: /^Go to the (house|pool)$/ });
  await expect(travel).toHaveCount(1);
  if ((await travel.textContent()) === 'Go to the pool') await travel.click();
  await expect(button(page, 'Go to the house')).toBeVisible();
  await button(page, 'Go to the house').click();
  await expect(button(page, 'Go to the pool')).toBeVisible();
  await expect.poll(() => scrolledTo(page)).toBeLessThan(200);
  await button(page, 'See everything').click();
  await expect(travel).toHaveCount(0);
  const { width } = page.viewportSize()!;
  const canvas = await page.locator('canvas.scene').boundingBox();
  expect(canvas!.width).toBeLessThanOrEqual(width + 2);
  await button(page, 'Look closer').click();
  await expect(button(page, 'See everything')).toBeVisible();
});

test('test_villa_when_dragged_with_a_mouse_moves_and_taps_nobody', async ({ page }) => {
  await openVilla(page);
  await expect(button(page, 'Kofi')).toBeAttached();
  const said = await page.getByRole('status').textContent();
  const before = await scrolledTo(page);
  const direction = before > 400 ? 1 : -1;
  await page.mouse.move(195, 420);
  await page.mouse.down();
  await page.mouse.move(195 + 60 * direction, 420, { steps: 4 });
  await page.mouse.move(195 + 150 * direction, 420, { steps: 4 });
  await page.mouse.up();
  expect(Math.abs((await scrolledTo(page)) - before)).toBeGreaterThan(100);
  await expect(page.getByRole('status')).toHaveText(said ?? '');
});

test('test_villa_when_motion_is_reduced_stands_still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openVilla(page);
  await expect(button(page, 'Kofi')).toBeAttached();
  const picture = () =>
    page.locator('canvas.scene').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
  const before = await picture();
  await page.waitForTimeout(1_500);
  expect((await picture()) === before).toBe(true);
});

test('test_villa_when_phone_is_small_does_not_scroll_the_page_sideways', async ({ page }) => {
  await page.setViewportSize(SMALL_PHONE);
  await openVilla(page);
  await expect(button(page, 'Kofi')).toBeAttached();
  await expectNoSidewaysScrolling(page);
  await button(page, "Who's here").click();
  await expectNoSidewaysScrolling(page);
});

test('test_backButton_when_used_goes_back_to_the_villa', async ({ page }) => {
  await openVilla(page);
  await button(page, 'My character').click();
  await expect(heading(page, 'My character')).toBeFocused();
  expect(new URL(page.url()).pathname).toBe('/me');
  await page.goBack();
  await expectVilla(page);
  await expect(heading(page, 'The villa')).toBeFocused();
  await expect(bubble(page)).not.toContainText('I made it!');
});
