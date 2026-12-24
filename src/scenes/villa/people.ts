import type { Look } from '../../shared/look.ts';
import { FUR } from '../characters/cat.ts';
import { FRAME_HEIGHT, FRAME_WIDTH, waistOf, type Pose } from '../characters/parts.ts';
import { INK, rect, SHADOW, type Paint } from '../pixels.ts';
import { duckBack, duckFront, splash } from './moving.ts';
import type { Activity } from './routes.ts';
import type { Place } from './routine.ts';

export type Actor = {
  place: Place;
  look: Look;
  wear: (pose: Pose) => HTMLCanvasElement;
  /** Their number in the list, so that not everybody bobs at once. */
  turn: number;
  isCatching: boolean;
  /** Shouting, and red in the face from it. */
  isMad: boolean;
};
type Moment = { seconds: number; isStill: boolean };
type Point = { x: number; y: number };

const FEET = 37;
const MARKER = '#ff6f91';
const HEART = [
  [0, 0, 2, 1],
  [3, 0, 2, 1],
  [0, 1, 5, 1],
  [1, 2, 3, 1],
  [2, 3, 1, 1],
] as const;
const SNORE = [
  [0, 0, 4, 1],
  [2, 1, 1, 1],
  [1, 2, 1, 1],
  [0, 3, 4, 1],
] as const;
const SITTING: readonly Activity[] = ['lie', 'sit', 'pet', 'table', 'drink'];
const POSES: Partial<Record<Activity, Pose>> = {
  ...{ cook: 'cook', eat: 'eat', sit: 'sit', pet: 'sit', roof: 'roof', drink: 'drink' },
};

function poseOf({ place, isCatching, isMad }: Actor, seconds: number): Pose {
  const { isSwimming, isWalking, isTipsy, activity } = place;
  if (isMad) return isSwimming ? 'madWet' : 'mad';
  if (isCatching) return isSwimming ? 'wetReach' : 'reach';
  if (isSwimming) return 'wet';
  if (!isWalking) return POSES[activity] ?? 'stand';
  const isLeftFoot = Math.floor(seconds * 6) % 2 === 1;
  if (isTipsy) return isLeftFoot ? 'tipsyA' : 'tipsyB';
  return isLeftFoot ? 'stepA' : 'stepB';
}

/** How far somebody is off their spot, because they float, dance or talk with their whole body. */
function bobOf({ place, turn }: Actor, seconds: number): number {
  const { activity, isSwimming, isWalking } = place;
  if (SITTING.includes(activity)) return 0;
  if (isSwimming) return Math.round(Math.sin(seconds * 2 + turn));
  if (isWalking) return 0;
  const isHopping = activity === 'dance' || activity === 'roof';
  if (isHopping && Math.sin(seconds * 14) > 0) return -1;
  return activity === 'talk' && Math.sin(seconds * 5 + turn * 2) > 0.7 ? -1 : 0;
}

/** Where somebody's feet are drawn, on whole pixels. */
export function footingOf(actor: Actor, { seconds, isStill }: Moment): Point {
  const { place, isMad, isCatching } = actor;
  if (isStill) return { x: Math.round(place.x), y: Math.round(place.y) };
  const shake = isMad ? Math.sin(seconds * 40) : 0;
  const jump = isCatching && !place.isSwimming ? 2 : 0;
  return {
    x: Math.round(place.x + shake),
    y: Math.round(place.y + bobOf(actor, seconds) - jump),
  };
}

function stamp(paint: Paint, art: HTMLCanvasElement, { x, y }: Point, rows: number): void {
  paint.drawImage(art, 0, 0, FRAME_WIDTH, rows, x, y, FRAME_WIDTH, rows);
}

function stampPerson(paint: Paint, actor: Actor, at: Point, rows: number, seconds: number): void {
  const art = actor.wear(poseOf(actor, seconds));
  paint.save();
  paint.translate(at.x, 0);
  if (actor.place.isFlipped) paint.scale(-1, 1);
  stamp(paint, art, { x: -11, y: at.y }, rows);
  paint.restore();
}

function snore(paint: Paint, { x, y }: Point, { seconds }: Moment, turn: number): void {
  const rise = (seconds * 3 + turn * 4) % 16;
  for (const [right, down, width, height] of SNORE) {
    rect(paint, x + 8 + rise / 4 + right, y - 32 - rise + down, width, height, '#ffffff');
  }
}

function drawInWater(paint: Paint, actor: Actor, { x, y }: Point, seconds: number): void {
  const waist = waistOf(actor.look);
  const isOnDuck = actor.place.activity === 'duck';
  if (isOnDuck) duckBack(paint, x, y);
  stampPerson(paint, actor, { x, y: y - 3 - waist }, waist, seconds);
  if (isOnDuck) {
    duckFront(paint, x, y);
    return;
  }
  rect(paint, x - 11, y - 4, 22, 1, '#ffffff');
  rect(paint, x - 8, y - 2, 16, 1, '#8ee9e8');
}

/** Somebody in the garden or the pool. People in the house and the cars only show their face. */
export function drawPerson(paint: Paint, actor: Actor, moment: Moment): void {
  const { place, look, turn } = actor;
  const { activity, isHidden, isSwimming } = place;
  if (place.splash !== null) splash(paint, place.splash);
  if (isHidden || activity === 'house' || activity === 'car') return;
  const at = footingOf(actor, moment);
  if (isSwimming) {
    drawInWater(paint, actor, at, moment.seconds);
    return;
  }
  if (activity === 'table' || activity === 'drink') {
    const waist = waistOf(look);
    stampPerson(paint, actor, { x: at.x, y: at.y - waist }, waist, moment.seconds);
    return;
  }
  if (activity !== 'lie') {
    rect(paint, at.x - 5, Math.round(place.y) - 1, 11, 3, 'rgb(43 36 64 / .25)');
  }
  stampPerson(paint, actor, { x: at.x, y: at.y - FEET }, FRAME_HEIGHT, moment.seconds);
  if (activity === 'lie' && !moment.isStill) snore(paint, at, moment, turn);
}

/** A face as small as it is seen through a window. */
export function drawFace(paint: Paint, { hair, skin }: Look, x: number, y: number): void {
  rect(paint, x, y, 6, 3, hair);
  rect(paint, x, y + 2, 6, 5, skin);
  rect(paint, x + 1, y + 3, 1, 1, INK);
  rect(paint, x + 4, y + 3, 1, 1, INK);
}

function hearts(paint: Paint, { x, y }: Point, { seconds, isStill }: Moment, count: 1 | 3): void {
  for (let i = 0; i < count; i += 1) {
    const rise = isStill ? 4 + i * 4 : (seconds * 3 + i * 5) % 14;
    if (rise >= 10) continue;
    const left = x - 4 + i * 5 - (count === 3 ? 5 : 0);
    for (const [right, down, width, height] of HEART) {
      rect(paint, left + right, y - 20 - rise + down, width, height, MARKER);
    }
  }
}

/** The cat wags its tail, blinks, and has more hearts to give while somebody pets it. */
export function drawCat(
  paint: Paint,
  sprite: HTMLCanvasElement,
  { at: { x, y }, isPetted }: { at: Point; isPetted: boolean },
  moment: Moment,
): void {
  const flick = Math.sin(moment.seconds * 2.2) > 0.3 ? 2 : 0;
  rect(paint, x - 6, y - 1, 14, 3, SHADOW);
  rect(paint, x + 6, y - 5 - flick, 5, 4, INK);
  rect(paint, x + 6, y - 4 - flick, 4, 2, FUR.orange);
  rect(paint, x + 9, y - 4 - flick, 1, 2, FUR.dark);
  hearts(paint, { x, y }, moment, isPetted ? 3 : 1);
  stamp(paint, sprite, { x: x - 11, y: y - FEET }, FRAME_HEIGHT);
  if (!isPetted && moment.seconds % 4 >= 0.25) return;
  rect(paint, x - 2, y - 9, 1, 1, FUR.brown);
  rect(paint, x + 2, y - 9, 1, 1, INK);
}

/** The small arrow over your own character. x and y are where the character's head ends. */
export function drawMarker(paint: Paint, { x, y }: Point, { seconds, isStill }: Moment): void {
  const top = y - 5 + (!isStill && Math.sin(seconds * 5) > 0 ? 1 : 0);
  rect(paint, x - 4, top, 9, 2, INK);
  rect(paint, x - 3, top, 7, 1, MARKER);
  rect(paint, x - 2, top + 2, 5, 1, MARKER);
  rect(paint, x, top + 3, 1, 1, MARKER);
}
