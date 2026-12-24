import { expect, test } from 'vitest';
import { profileInput } from '../../shared/profile.ts';
import { profileProblem, toProfile } from './profile-text.ts';

test('test_toProfile_when_text_is_messy_matches_what_the_server_saves', () => {
  const profile = toProfile({ name: '  Maya  Lou ', text: ' hi \n\n\u202eWATCH OUT!!!\n' });
  expect(profile).toEqual({ name: 'Maya Lou', lines: ['hi', 'WATCH OUT!!!'] });
  expect(profileInput.parse(profile)).toEqual(profile);
});

test.each([
  [{ name: 'Maya', text: '' }],
  [{ name: '🦆'.repeat(24), text: '🦆'.repeat(60) }],
  [{ name: 'مايا', text: Array(8).fill('hi').join('\n\n') }],
])('test_profileProblem_when_given_%j_is_fine', (draft) => {
  expect(profileProblem(draft)).toBeNull();
  expect(profileInput.safeParse(toProfile(draft)).success).toBe(true);
});

test.each([
  [{ name: ' \u200b ', text: '' }, 'Type a name or nickname first.'],
  [{ name: 'x'.repeat(25), text: '' }, 'That name has 25 letters. 24 is the most.'],
  [{ name: 'Maya', text: `hi\n\n${'x'.repeat(61)}` }, 'Line 3 has 61 letters. 60 is the most.'],
  [{ name: 'Maya', text: Array(9).fill('hi').join('\n') }, "That's 9 lines. 8 is the most."],
])('test_profileProblem_when_given_%j_says_what_is_wrong', (draft, problem) => {
  expect(profileProblem(draft)).toBe(problem);
  expect(profileInput.safeParse(toProfile(draft)).success).toBe(false);
});
