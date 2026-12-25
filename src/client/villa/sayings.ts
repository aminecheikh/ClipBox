import type { Activity } from '../../scenes/villa/routes.ts';
import type { Place } from '../../scenes/villa/routine.ts';

type Doing = { label: string; sayings: readonly string[] };

const DOINGS: Readonly<Record<Activity, Doing>> = {
  polo: { label: 'playing water polo', sayings: ['Over here!', 'That splash was the ball.'] },
  float: { label: 'floating in the pool', sayings: ['I live here now.', 'I am a leaf.'] },
  duck: { label: 'riding the rubber duck', sayings: ['Full speed ahead, duck.', 'She steers.'] },
  bomb: {
    label: 'jumping into the pool',
    sayings: ['Everybody watching?', 'One more, a big one.'],
  },
  lie: { label: 'snoozing in the sun', sayings: ['Five more minutes.', 'Zzz...'] },
  sit: { label: 'taking a seat by the pool', sayings: ['Best seat in the house.'] },
  // The hot tub has words of its own on the sign, so nobody adds any here.
  tub: { label: 'soaking in the hot tub', sayings: [] },
  cook: { label: 'running the barbecue', sayings: ['Crispy is a flavour.', 'Two more minutes!'] },
  eat: { label: 'having a snack', sayings: ['This is only my first plate.', 'Mmm.'] },
  table: { label: 'sitting at the table', sayings: ['Is anybody eating that?', 'Cheers!'] },
  volley: { label: 'playing volleyball', sayings: ['I got it! I do not got it.', 'My serve!'] },
  dance: { label: 'dancing', sayings: ['This is my song.', 'They are all my song.'] },
  pet: { label: 'petting the cat', sayings: ['Who is a good cat?', 'She likes me best.'] },
  car: { label: 'trying out a car', sayings: ['Beep beep!', 'Where is the radio?'] },
  house: { label: 'inside the house', sayings: ['Has anybody seen my towel?', 'So cool in here.'] },
  talk: { label: 'having a chat', sayings: ['And then what?', 'No way.'] },
  roof: { label: 'up on the roof', sayings: ['Hello down there!', 'The clouds look soft.'] },
  drink: { label: 'finishing a drink', sayings: ['Glug.', 'I have an idea.'] },
  walk: { label: 'on the way somewhere', sayings: ['Wait for me!', 'Be right back.'] },
};

export const CAT_SAYINGS: readonly string[] = ['Mrrrp.', 'Purrrr.', 'You may pet me. Once.'];

/** What fits after "Kofi is". */
export const activityLabel = (activity: Activity): string => DOINGS[activity].label;

/** Somebody's own lines come first, then what anybody would say while doing this. */
export const sayingsFor = ({ activity }: Pick<Place, 'activity'>, lines: string[]): string[] => [
  ...lines,
  ...DOINGS[activity].sayings,
];

export const isShouted = (line: string): boolean => line.endsWith('!!!');
