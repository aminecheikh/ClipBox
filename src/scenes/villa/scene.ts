import type { Look } from '../../shared/look.ts';
import { catSprite } from '../characters/cat.ts';
import { createWardrobe } from '../characters/sprites.ts';
import { rect, type Paint } from '../pixels.ts';
import { PERGOLA_ROOF } from './buildings.ts';
import { ballAt, type Ball } from './games.ts';
import { hotTubFront, signPost, TUB_SIGN } from './garden.ts';
import { createGround } from './ground.ts';
import { VILLA } from './layout.ts';
import {
  ball,
  barbecueFire,
  car,
  CARS,
  duckBack,
  duckFront,
  parasol,
  steam,
  volleyballNet,
  water,
} from './moving.ts';
import { drawCat, drawFace, drawMarker, drawPerson, footingOf, type Actor } from './people.ts';
import { createRoutine, duckX, stillMoment, type Place } from './routine.ts';
import { createSurroundings, gardenClouds, skyClouds } from './surroundings.ts';
import type { View } from './view.ts';

type Focus = { me?: string; shouting?: string };
export type VillaScene = {
  placesAt(seconds: number): Place[];
  /** Draws on a canvas of `view.width` by `view.height` pixels. */
  draw(ctx: CanvasRenderingContext2D, view: View, seconds: number, focus: Focus): void;
};
export type VillaInput = {
  people: readonly { key: string; look: Look }[];
  tubSign: string | null;
  isStill: boolean;
};
type Frame = {
  paint: Paint;
  seconds: number;
  isStill: boolean;
  actors: readonly Actor[];
  ground: HTMLCanvasElement;
};
/** Whatever stands further down is drawn later, so it is in front. */
type Layered = { y: number; draw: () => void };

export const CAT_KEY = 'cat';
const CAT: Place = {
  ...{ key: CAT_KEY, x: 241, y: 143, height: 16, activity: 'sit', spot: null, splash: null },
  ...{ isHidden: false, isSwimming: false, isFlipped: false, isTipsy: false, isWalking: false },
};
const NET_Y = 120;
const DUCK_Y = 207;
const TUB_SIGN_Y = 164;
/** Enough sky above the villa for clouds. */
const CLOUD_SKY = 40;
const IDLE_BALLS = {
  polo: { x: 610, y: 150, floor: 152 },
  volley: { x: 388, y: 128, floor: 131 },
} as const;

const isHolding = (thrown: Ball | null, key: string): boolean =>
  thrown !== null &&
  ((thrown.from === key && thrown.share < 0.15) || (thrown.to === key && thrown.share > 0.75));

const actorAt = (actors: readonly Actor[], spot: string) =>
  actors.find(({ place }) => place.spot === spot);

type Box = readonly [x: number, y: number, width: number, height: number];

function copyGround({ paint, ground }: Frame, [x, y, width, height]: Box): void {
  paint.drawImage(ground, x, y, width, height, x, y, width, height);
}

function drawCar({ paint, seconds, isStill, actors }: Frame, id: keyof typeof CARS): void {
  const style = CARS[id];
  const driver = actorAt(actors, id);
  const shake = driver && !isStill && Math.sin(seconds * 16) > 0 ? 1 : 0;
  const y = style.y - shake;
  car(paint, { ...style, y });
  if (!driver) return;
  drawFace(paint, driver.look, style.x + 24, y - 18 - style.extraHeight);
  if (Math.sin(seconds * 5) > 0) {
    rect(paint, style.x + 46, style.y - 11, 5, 5, 'rgb(255 233 160 / .8)');
  }
}

function drawUpstairs({ paint, actors }: Frame): void {
  const resident = actorAt(actors, 'indoors');
  if (!resident) return;
  rect(paint, 214, 74, 9, 13, '#ffe27a');
  drawFace(paint, resident.look, 215, 79);
}

function drawTubSign(frame: Frame): void {
  copyGround(frame, [TUB_SIGN.x, TUB_SIGN.y, TUB_SIGN.width, TUB_SIGN.height]);
  TUB_SIGN.posts.forEach((x) => signPost(frame.paint, x, 153, 11));
}

function drawEmptyDuck({ paint, seconds }: Frame): void {
  const x = Math.round(duckX(seconds));
  duckBack(paint, x, DUCK_Y);
  duckFront(paint, x, DUCK_Y);
}

function drawStanding(frame: Frame, cat: HTMLCanvasElement): void {
  const { paint, actors } = frame;
  const isPetted = actorAt(actors, 'cat') !== undefined;
  const things: Layered[] = [
    ...actors.map((actor) => ({
      y: actor.place.y,
      draw: () => drawPerson(paint, actor, frame),
    })),
    { y: CAT.y, draw: () => drawCat(paint, cat, { at: CAT, isPetted }, frame) },
    { y: CARS.car1.y, draw: () => drawCar(frame, 'car1') },
    { y: CARS.car2.y, draw: () => drawCar(frame, 'car2') },
    { y: NET_Y, draw: () => volleyballNet(paint) },
    { y: TUB_SIGN_Y, draw: () => drawTubSign(frame) },
    ...(actorAt(actors, 'duck') ? [] : [{ y: DUCK_Y, draw: () => drawEmptyDuck(frame) }]),
  ];
  [...things].sort((a, b) => a.y - b.y).forEach(({ draw }) => draw());
  if (actorAt(actors, 'pergola1') ?? actorAt(actors, 'pergola2')) copyGround(frame, PERGOLA_ROOF);
}

function drawMe(frame: Frame, me: string | undefined): void {
  const actor = frame.actors.find(({ place }) => place.key === me);
  if (!actor || actor.place.isHidden) return;
  const { x, y } = footingOf(actor, frame);
  drawMarker(frame.paint, { x, y: y - actor.place.height }, frame);
}

/** Remembers the last surroundings, which only change when the screen does. */
function createBackdrop(): (view: View) => HTMLCanvasElement {
  let last: { size: string; canvas: HTMLCanvasElement } | null = null;
  return (view) => {
    const size = [view.width, view.height, view.offsetX, view.offsetY].join();
    if (last?.size !== size) last = { size, canvas: createSurroundings(view) };
    return last.canvas;
  };
}

/** Gives everybody their clothes once, and then says who does what at a moment. */
function createCast(people: VillaInput['people']) {
  const wardrobes = people.map(({ look }) => createWardrobe(look));
  return (places: readonly Place[], balls: readonly (Ball | null)[], focus: Focus) =>
    people.flatMap(({ key, look }, turn): Actor[] => {
      const [place, wear] = [places[turn], wardrobes[turn]];
      if (!place || !wear) return [];
      const isMad = look.habit === 'shouter' && focus.shouting === key;
      const isCatching = balls.some((thrown) => isHolding(thrown, key));
      return [{ place, look, wear, turn, isCatching, isMad }];
    });
}

/** The living villa. It knows nothing about names, the page or the network. */
export function createVillaScene({ people, tubSign, isStill }: VillaInput): VillaScene {
  const ground = createGround(tubSign);
  const cat = catSprite();
  const backdropFor = createBackdrop();
  const actorsAt = createCast(people);
  const whereAt = createRoutine(
    VILLA,
    people.map(({ key, look }) => ({ key, habit: look.habit })),
    isStill,
  );

  function draw(paint: Paint, view: View, time: number, focus: Focus): void {
    const seconds = isStill ? stillMoment(time) : time;
    const drift = isStill ? 0 : seconds;
    const places = whereAt(time);
    const [polo, volley] = [ballAt(places, 'polo', seconds), ballAt(places, 'volley', seconds)];
    const actors = actorsAt(places, [polo, volley], focus);
    const frame: Frame = { paint, seconds, isStill, actors, ground };
    const hasSurroundings = view.isWhole || view.height > VILLA.height;

    paint.setTransform(1, 0, 0, 1, 0, 0);
    if (hasSurroundings) paint.drawImage(backdropFor(view), 0, 0);
    if (hasSurroundings && view.offsetY > CLOUD_SKY) skyClouds(paint, view, drift);
    paint.setTransform(1, 0, 0, 1, view.offsetX, view.offsetY);
    paint.drawImage(ground, 0, 0);
    water(paint, seconds);
    barbecueFire(paint, seconds);
    drawUpstairs(frame);
    drawStanding(frame, cat);
    hotTubFront(paint);
    steam(paint, seconds);
    ball(paint, polo ?? IDLE_BALLS.polo, ['#ffe14d', '#e0a52e']);
    ball(paint, volley ?? IDLE_BALLS.volley, ['#ffffff', '#4f7fd6']);
    parasol(paint, 452, 92);
    parasol(paint, 676, 96);
    drawMe(frame, focus.me);
    if (!hasSurroundings) gardenClouds(paint, drift);
  }

  return { placesAt: (seconds) => [...whereAt(seconds), CAT], draw };
}
