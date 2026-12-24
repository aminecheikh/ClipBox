import { isDeepStrictEqual } from 'node:util';
import { expect, type Locator, type Page } from '@playwright/test';
import type { Look } from '../../src/shared/look.ts';
import type { CrewMember } from '../../src/shared/schemas.ts';
import type { Invited } from './invite.ts';

export const PASSWORD = 'the duck stole my towel';
export const SMALL_PHONE = { width: 360, height: 640 };

export const button = (page: Page | Locator, name: string) =>
  page.getByRole('button', { name, exact: true });
export const heading = (page: Page, name: string) => page.getByRole('heading', { name });
export const characters = (page: Page) => page.getByRole('button', { name: /^Character \d+$/ });

export const comeIn = (page: Page | Locator) => button(page, 'Come in').click();

export async function expectVilla(page: Page) {
  await expect(heading(page, 'The villa')).toBeAttached();
  await expect(button(page, 'My character')).toBeVisible();
}

export const expectFrontDoor = (page: Page) =>
  expect(heading(page, 'Find yourself and tap to come in')).toBeVisible();

export async function pickPassword(page: Page, password = PASSWORD) {
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Same password again').fill(password);
  await comeIn(page);
}

/** Opens the link of somebody with a starter look, who is shown at once. */
export async function openLink(page: Page, link: string) {
  await page.goto(link);
  await button(page, "That's me").click();
}

export async function join(page: Page, invited: Invited) {
  await openLink(page, invited.link);
  await pickPassword(page);
  await expectVilla(page);
}

export async function signIn(page: Page | Locator, email: string, password = PASSWORD) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await comeIn(page);
}

export async function signOut(page: Page) {
  await button(page, 'My character').click();
  await button(page, 'Sign out').click();
  await expectFrontDoor(page);
}

export const skipTheGame = (page: Page) => button(page, 'Skip the game').click();

/** The answer has no habits, because visitors may not know them. */
function withoutHabit(look: Look): Look {
  const visible = { ...look };
  delete visible.habit;
  return visible;
}

/** The order is random, so this finds a look by the answer the page got. */
const numberOf = (looks: Look[], look: Look | null) =>
  looks.findIndex((other) => look !== null && isDeepStrictEqual(other, withoutHabit(look))) + 1;

/** Opens the front door and says which button belongs to a look. */
export async function openFrontDoor(page: Page, look: Look | null = null): Promise<number> {
  // The page before may be waiting for the same answer.
  await page.goto('about:blank');
  const answer = page.waitForResponse('**/api/crew');
  await page.goto('/');
  const { looks } = (await (await answer).json()) as { looks: Look[] };
  await expect(characters(page)).toHaveCount(looks.length);
  return numberOf(looks, look);
}

/** The same for an invitation. */
export async function openCrew(page: Page, { link, look }: Invited): Promise<number> {
  const answer = page.waitForResponse('**/api/links/look');
  await page.goto(link);
  const { crew } = (await (await answer).json()) as { crew: CrewMember[] };
  await expect(heading(page, 'Find yourself')).toBeVisible();
  return numberOf(
    crew.map((member) => member.look),
    look,
  );
}

export const tapCharacter = (page: Page, number: number) =>
  button(page, `Character ${number}`).click();

export async function sayName(page: Page, name: string) {
  await page.getByLabel('And you are...?').fill(name);
  await button(page, "That's me").click();
}

export const expectNoSidewaysScrolling = async (page: Page) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
