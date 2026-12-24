import type { Spot, Waypoint } from './routes.ts';

export type Area = { left: number; right: number; top: number; bottom: number };
export type Layout = {
  width: number;
  height: number;
  /** Pixels in a second, for everybody who walks or swims. */
  speed: number;
  paths: Readonly<Record<string, Waypoint>>;
  spots: Readonly<Record<string, Spot>>;
  /** Where people get wet. */
  water: readonly Area[];
  /** One list of spots for each person, one spot for each round. */
  routines: ReadonlyArray<readonly string[]>;
  /** The only way onto the roof, straight after a drink at the table. */
  climberRoutine: readonly string[];
};

const paths: Layout['paths'] = {
  door: { x: 213, y: 133, links: ['front'] },
  front: { x: 205, y: 150, links: ['lawn', 'olive'] },
  lawn: { x: 180, y: 160, links: ['round', 'gravel', 'olive'] },
  round: { x: 142, y: 168, links: ['drive'] },
  drive: { x: 78, y: 168, links: ['pergola'] },
  pergola: { x: 62, y: 160, links: [] },
  gravel: { x: 150, y: 180, links: [] },
  olive: { x: 262, y: 170, links: ['gap'] },
  gap: { x: 296, y: 156, links: ['stairsFoot', 'path1'] },
  stairsFoot: { x: 277, y: 132, links: ['stairsTop'] },
  stairsTop: { x: 277, y: 92, links: ['eaves'] },
  eaves: { x: 252, y: 60, links: [] },
  path1: { x: 308, y: 152, links: ['path2', 'yard', 'lane'] },
  path2: { x: 372, y: 139, links: ['path3'] },
  path3: { x: 440, y: 127, links: ['deck1'] },
  yard: { x: 356, y: 102, links: ['tables'] },
  tables: { x: 367, y: 52, links: [] },
  lane: { x: 312, y: 164, links: ['tubSide'] },
  tubSide: { x: 313, y: 200, links: [] },
  deck1: { x: 455, y: 123, links: ['deck2'] },
  deck2: { x: 554, y: 123, links: ['deck3', 'poolSteps'] },
  deck3: { x: 668, y: 126, links: ['edge1'] },
  edge1: { x: 672, y: 152, links: ['edge2'] },
  edge2: { x: 674, y: 204, links: [] },
  poolSteps: { x: 554, y: 160, links: [] },
};

const spots: Layout['spots'] = {
  polo1: { x: 472, y: 178, links: ['poolSteps'], activity: 'polo' },
  polo2: { x: 528, y: 168, links: ['poolSteps'], activity: 'polo' },
  polo3: { x: 584, y: 186, links: ['poolSteps'], activity: 'polo', facesLeft: true },
  polo4: { x: 634, y: 176, links: ['poolSteps'], activity: 'polo', facesLeft: true },
  float1: { x: 590, y: 164, links: ['poolSteps'], activity: 'float' },
  float2: { x: 500, y: 164, links: ['poolSteps'], activity: 'float' },
  duck: { x: 520, y: 207, links: ['poolSteps'], activity: 'duck' },
  board: { x: 684, y: 206, links: ['edge2'], activity: 'bomb' },
  lounger1: { x: 478, y: 113, links: ['deck1', 'deck2'], activity: 'lie' },
  lounger2: { x: 504, y: 113, links: ['deck1', 'deck2'], activity: 'lie' },
  lounger3: { x: 530, y: 113, links: ['deck1', 'deck2'], activity: 'lie' },
  lounger4: { x: 578, y: 113, links: ['deck2', 'deck3'], activity: 'lie' },
  lounger5: { x: 604, y: 113, links: ['deck2', 'deck3'], activity: 'lie' },
  lounger6: { x: 630, y: 113, links: ['deck2', 'deck3'], activity: 'lie' },
  seat: { x: 686, y: 156, links: ['edge1'], activity: 'sit' },
  tub1: { x: 339, y: 203, links: ['tubSide'], activity: 'tub' },
  tub2: { x: 361, y: 203, links: ['tubSide'], activity: 'tub', facesLeft: true },
  grill: { x: 331, y: 100, links: ['yard', 'path1'], activity: 'cook', facesLeft: true },
  buffet: { x: 362, y: 98, links: ['yard'], activity: 'eat', facesLeft: true },
  table1: { x: 391, y: 56, links: ['tables'], activity: 'table' },
  table2: { x: 408, y: 56, links: ['tables'], activity: 'table' },
  table3: { x: 427, y: 56, links: ['tables'], activity: 'table' },
  table4: { x: 444, y: 56, links: ['tables'], activity: 'table' },
  volley1: { x: 322, y: 130, links: ['path1'], activity: 'volley' },
  volley2: { x: 348, y: 116, links: ['path1', 'yard'], activity: 'volley' },
  volley3: { x: 404, y: 114, links: ['path2', 'path3'], activity: 'volley', facesLeft: true },
  volley4: { x: 424, y: 127, links: ['path2', 'path3'], activity: 'volley', facesLeft: true },
  music: { x: 406, y: 112, links: ['path2', 'path3'], activity: 'dance' },
  round1: { x: 122, y: 164, links: ['round'], activity: 'eat' },
  round2: { x: 162, y: 164, links: ['round', 'lawn'], activity: 'eat', facesLeft: true },
  pergola1: { x: 24, y: 153, links: ['pergola'], activity: 'table' },
  pergola2: { x: 43, y: 153, links: ['pergola'], activity: 'table' },
  cat: { x: 222, y: 149, links: ['front'], activity: 'pet' },
  car1: { x: 113, y: 200, links: ['gravel'], activity: 'car' },
  car2: { x: 181, y: 208, links: ['gravel'], activity: 'car' },
  indoors: { x: 213, y: 131, links: ['door'], activity: 'house' },
  chat1: { x: 174, y: 162, links: ['lawn'], activity: 'talk' },
  chat2: { x: 196, y: 162, links: ['lawn'], activity: 'talk', facesLeft: true },
  chat3: { x: 656, y: 123, links: ['deck3'], activity: 'talk' },
  chat4: { x: 676, y: 124, links: ['deck3'], activity: 'talk', facesLeft: true },
  roof: { x: 190, y: 46, links: ['eaves'], activity: 'roof' },
};

/**
 * People take these in order. In every round each spot is used once, and two of the first twelve
 * have a ball to play with.
 */
const routines: Layout['routines'] = [
  ['polo1', 'volley1', 'lounger1', 'buffet', 'duck', 'chat1', 'indoors', 'grill'],
  ['polo2', 'volley3', 'car2', 'grill', 'polo4', 'lounger1', 'volley1', 'table3'],
  ['polo3', 'grill', 'tub1', 'volley1', 'cat', 'chat2', 'car1', 'table2'],
  ['polo4', 'volley2', 'tub2', 'lounger3', 'car1', 'duck', 'cat', 'tub1'],
  ['duck', 'lounger5', 'cat', 'chat3', 'tub1', 'float1', 'volley3', 'pergola1'],
  ['board', 'volley4', 'indoors', 'tub1', 'polo2', 'cat', 'lounger5', 'tub2'],
  ['lounger2', 'duck', 'float1', 'volley3', 'tub2', 'seat', 'pergola1', 'round2'],
  ['tub1', 'chat1', 'float2', 'chat4', 'lounger4', 'board', 'volley2', 'table4'],
  ['tub2', 'chat2', 'lounger6', 'volley4', 'seat', 'table3', 'grill', 'pergola2'],
  ['table1', 'round1', 'volley1', 'float1', 'chat1', 'polo4', 'pergola2', 'polo2'],
  ['table2', 'car1', 'volley3', 'round2', 'buffet', 'polo1', 'round1', 'polo4'],
  ['grill', 'table1', 'round2', 'volley2', 'polo3', 'indoors', 'buffet', 'table1'],
  ['round1', 'cat', 'round1', 'tub2', 'grill', 'table2', 'lounger4', 'round1'],
  ['volley1', 'float1', 'table1', 'polo2', 'pergola1', 'tub1', 'board', 'chat3'],
  ['volley3', 'polo1', 'chat3', 'round1', 'table1', 'lounger4', 'car2', 'duck'],
  ['pergola1', 'indoors', 'chat4', 'polo1', 'table2', 'grill', 'music', 'lounger1'],
  ['pergola2', 'lounger2', 'volley2', 'cat', 'float2', 'tub2', 'table1', 'buffet'],
  ['float1', 'polo4', 'lounger4', 'pergola1', 'volley3', 'round1', 'table2', 'car1'],
  ['seat', 'music', 'board', 'pergola2', 'volley1', 'lounger2', 'tub1', 'polo3'],
  ['car1', 'seat', 'pergola1', 'polo4', 'chat2', 'pergola2', 'float2', 'cat'],
];

export const VILLA: Layout = {
  width: 720,
  height: 240,
  speed: 40,
  paths,
  spots,
  water: [
    { left: 452, right: 656, top: 137, bottom: 211 },
    { left: 539, right: 569, top: 128, bottom: 140 },
    { left: 326, right: 374, top: 178, bottom: 207 },
  ],
  routines,
  climberRoutine: ['music', 'table2', 'roof', 'indoors', 'polo1', 'table1', 'volley4', 'chat2'],
};
