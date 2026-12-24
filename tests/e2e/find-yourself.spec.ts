import { expect } from '@playwright/test';
import { readMadeUp, takeInvite } from './invite.ts';
import {
  button,
  characters,
  expectNoSidewaysScrolling,
  expectVilla,
  heading,
  openCrew,
  pickPassword,
  sayName,
  SMALL_PHONE,
  tapCharacter,
} from './steps.ts';
import { test } from './visitor.ts';

test('test_findYourself_when_wrong_twice_then_right_signs_in', async ({ page }) => {
  const mine = await openCrew(page, await takeInvite('own'));
  await tapCharacter(page, mine === 1 ? 2 : 1);
  await sayName(page, 'Maya');
  await expect(page.getByRole('alert')).toHaveText(
    "That's not who this link is for. If you can't find yourself, ask for your own link.",
  );
  await button(page, 'Pick somebody else').click();
  await tapCharacter(page, mine);
  await sayName(page, 'Noor');
  await expect(page.getByRole('alert')).toHaveText(
    'Hmm, I know you by another name. It starts with M.',
  );
  await sayName(page, ' maya');
  await expect(heading(page, 'There you are!')).toBeVisible();
  await pickPassword(page);
  await expectVilla(page);
  await expect(page.getByText('I made it!').first()).toBeVisible();
});

test('test_findYourself_when_name_is_empty_asks_for_it', async ({ page }) => {
  await openCrew(page, await takeInvite('own'));
  await tapCharacter(page, 1);
  await button(page, "That's me").click();
  await expect(page.getByRole('alert')).toHaveText('Type your name first.');
});

test('test_findYourself_when_opened_shows_no_name_and_fits_a_small_phone', async ({ page }) => {
  await page.setViewportSize(SMALL_PHONE);
  await openCrew(page, await takeInvite('own'));
  await expect(characters(page).nth(12)).toBeVisible();
  const content = await page.content();
  const { characters: madeUp } = await readMadeUp();
  for (const { name } of [{ name: 'Maya' }, ...madeUp]) expect(content).not.toContain(name);
  await expectNoSidewaysScrolling(page);
});

test('test_join_when_the_character_is_somebody_else_does_not_let_them_in', async ({ page }) => {
  const { link } = await takeInvite();
  await page.goto(link);
  await expect(page.getByRole('img', { name: 'Maya' })).toBeVisible();
  await button(page, "That's not me").click();
  await expect(page.getByRole('alert')).toHaveText(
    "That's not who this link is for. If you can't find yourself, ask for your own link.",
  );
  await button(page, 'Oh wait, it is me').click();
  await expect(heading(page, 'Is that you, Maya?')).toBeVisible();
});
