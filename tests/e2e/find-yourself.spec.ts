import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import type { CrewMember } from '../../src/shared/schemas.ts';
import { MADE_UP, takeInvite, type Invited } from './invite.ts';

const PASSWORD = 'the duck stole my towel';

/** Opens the link and says which button is the invited character, because the order is random. */
async function openCrew(page: Page, { link, look }: Invited): Promise<number> {
  const answer = page.waitForResponse('**/api/links/look');
  await page.goto(link);
  const { crew } = (await (await answer).json()) as { crew: CrewMember[] };
  await expect(page.getByRole('heading', { name: 'Find yourself' })).toBeVisible();
  return crew.findIndex((member) => member.look.hair === look?.hair) + 1;
}

const tap = (page: Page, number: number) =>
  page.getByRole('button', { name: `Character ${number}`, exact: true }).click();

async function sayName(page: Page, name: string) {
  await page.getByLabel('And you are...?').fill(name);
  await page.getByRole('button', { name: "That's me" }).click();
}

test('test_findYourself_when_wrong_twice_then_right_signs_in', async ({ page }) => {
  const mine = await openCrew(page, await takeInvite('own'));
  await tap(page, mine === 1 ? 2 : 1);
  await sayName(page, 'Maya');
  await expect(page.getByRole('alert')).toHaveText(
    "That's not who this link is for. If you can't find yourself, ask for your own link.",
  );
  await tap(page, mine);
  await sayName(page, 'Noor');
  await expect(page.getByRole('alert')).toHaveText(
    'Hmm, I know you by another name. It starts with M.',
  );
  await sayName(page, ' maya');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Same password again').fill(PASSWORD);
  await page.getByRole('button', { name: 'Come in' }).click();
  await expect(page.getByRole('heading', { name: 'Hello, Maya!' })).toBeVisible();
});

test('test_findYourself_when_opened_shows_no_name_and_fits_a_small_phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openCrew(page, await takeInvite('own'));
  const { characters } = JSON.parse(await readFile(MADE_UP, 'utf8')) as {
    characters: { name: string }[];
  };
  await expect(page.getByRole('button', { name: /^Character/ }).nth(12)).toBeVisible();
  const content = await page.content();
  for (const { name } of [{ name: 'Maya' }, ...characters]) expect(content).not.toContain(name);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
