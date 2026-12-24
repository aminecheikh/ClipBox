import type { Look } from '../../shared/look.ts';
import { INK, shade } from '../pixels.ts';
import { HAIR } from './hair.ts';
import { APRON, BLUSH, bottle, facePart, PINEAPPLE, PLATE, SHOUT, smile } from './props.ts';

export type Part = readonly [x: number, y: number, width: number, height: number, color: string];

export const POSES = [
  ...(['stand', 'stepA', 'stepB', 'sit', 'reach', 'wet', 'wetReach', 'cook', 'eat'] as const),
  ...(['mad', 'madWet', 'drink', 'tipsyA', 'tipsyB', 'roof'] as const),
] as const;
export type Pose = (typeof POSES)[number];

export const FRAME_WIDTH = 24;
export const FRAME_HEIGHT = 38;

const HEAD_X = 3;
/** From the top of the head to the ground, without the legs. */
const BODY_HEIGHT = 23;
const SITTING_LEG = 3;
const HIP = 20;
const RED_FACE = '#ff7658';
const SHOES = '#f7f4ee';
const SLEEVE_LENGTH = { none: 0, tee: 4, long: 6 } as const;

/** The row of the frame where the water or a table cuts somebody off. */
export const waistOf = (look: Look): number => FRAME_HEIGHT - 8 - look.leg;

const isWet = (pose: Pose) => pose === 'wet' || pose === 'wetReach' || pose === 'madWet';
const isMad = (pose: Pose) => pose === 'mad' || pose === 'madWet';
const hasArmsUp = (pose: Pose) => pose === 'reach' || pose === 'wetReach' || pose === 'roof';
const isTipsy = (pose: Pose) => pose === 'tipsyA' || pose === 'tipsyB' || pose === 'roof';

const sleeveColor = (look: Look) =>
  look.sleeve === 'none' ? look.skin : (look.jacket ?? look.top);

/** The same person with the colours and clothes they have in this pose. */
function dressFor(look: Look, pose: Pose): Look {
  const isRed = isMad(pose) && look.habit === 'shouter';
  const person: Look = isRed ? { ...look, skin: RED_FACE, grin: false } : look;
  if (pose === 'sit') return { ...person, leg: SITTING_LEG };
  if (!isWet(pose)) return person;
  return {
    ...person,
    top: look.swim ?? person.skin,
    jacket: undefined,
    sleeve: 'none',
    marks: [],
  };
}

function armsDown(look: Look): Part[] {
  const sleeve = SLEEVE_LENGTH[look.sleeve];
  return [1, 13].flatMap((x): Part[] => [
    [x, 12, 2, 8, look.skin],
    [x, 12, 2, sleeve, sleeveColor(look)],
  ]);
}

function armsUp(look: Look): Part[] {
  const upper = sleeveColor(look);
  const lower = look.sleeve === 'long' ? upper : look.skin;
  const left: Part[] = [
    [1, 10, 2, 4, upper],
    [0, 7, 2, 4, upper],
    [-1, 2, 2, 6, lower],
    [0, -1, 2, 4, lower],
    [1, -3, 2, 3, lower],
    [2, -5, 2, 3, look.skin],
  ];
  return left.flatMap(([x, y, width, height, color]): Part[] => [
    [x, y, width, height, color],
    [16 - x - width, y, width, height, color],
  ]);
}

function shorts({ leg, skin, pants }: Look): Part[] {
  return [
    [4, HIP + 2, 3, leg - 2, skin],
    [9, HIP + 2, 3, leg - 2, skin],
    [3, HIP, 10, 2, pants],
    [3, HIP + 2, 4, 1, pants],
    [9, HIP + 2, 4, 1, pants],
  ];
}

function trousers({ leg, cut, pants }: Look): Part[] {
  const flare = cut === 'wide' ? 1 : 0;
  return [
    [3, HIP, 10, 2, pants],
    [3 - flare, HIP + 2, 4 + flare, leg - 2, pants],
    [9, HIP + 2, 4 + flare, leg - 2, pants],
    [6, HIP + 2, 1, leg - 2, shade(pants, 0.8)],
    [12 + flare, HIP + 1, 1, leg - 1, shade(pants, 0.8)],
  ];
}

function feet({ leg, shoes = SHOES }: Look): Part[] {
  const ground = HIP + leg;
  return [
    [3, ground, 4, 2, shoes],
    [9, ground, 4, 2, shoes],
    [3, ground + 1, 4, 1, shade(shoes, 0.8)],
    [9, ground + 1, 4, 1, shade(shoes, 0.8)],
  ];
}

/** Legs and feet. While walking, one side is two pixels off the ground. */
function lowerBody(look: Look, pose: Pose): Part[] {
  const isLeftUp = pose === 'stepA' || pose === 'tipsyA';
  const isRightUp = pose === 'stepB' || pose === 'tipsyB';
  const isLifted = (x: number, width: number) => width < 10 && (x < 8 ? isLeftUp : isRightUp);
  const legs = look.cut === 'shorts' ? shorts(look) : trousers(look);
  return [
    ...legs.map(([x, y, width, height, color]): Part => {
      return [x, y, width, isLifted(x, width) ? height - 2 : height, color];
    }),
    ...feet(look).map(([x, y, width, height, color]): Part => {
      return [x, isLifted(x, width) ? y - 2 : y, width, height, color];
    }),
  ];
}

function upperBody({ top, skin, sleeve, open, jacket }: Look): Part[] {
  const hasOpenNeck = sleeve === 'none' || open;
  const neck: Part[] = hasOpenNeck
    ? [
        [5, 12, 6, 1, skin],
        [6, 13, 4, 1, skin],
      ]
    : [[6, 12, 4, 1, skin]];
  const overTop: Part[] = jacket
    ? [
        [3, 12, 2, 9, jacket],
        [11, 12, 2, 9, jacket],
        [12, 13, 1, 8, shade(jacket, 0.8)],
      ]
    : [];
  return [
    [3, 12, 10, 8, top],
    [12, 13, 1, 7, shade(top, 0.8)],
    [3, 19, 10, 1, shade(top, 0.8)],
    ...neck,
    ...overTop,
  ];
}

function head({ skin, grin = false }: Look): Part[] {
  const ear = shade(skin, 0.86);
  const cheek = shade(skin, 0.9);
  return [
    [6, 11, 4, 1, ear],
    [3, 2, 10, 8, skin],
    [4, 10, 8, 1, skin],
    [2, 6, 1, 2, ear],
    [13, 6, 1, 2, ear],
    [5, 6, 1, 2, INK],
    [10, 6, 1, 2, INK],
    [4, 8, 1, 1, cheek],
    [11, 8, 1, 1, cheek],
    ...smile(grin),
  ];
}

function propsFor(look: Look, pose: Pose): readonly Part[] {
  if (isMad(pose) && look.habit === 'shouter') return SHOUT;
  if (pose === 'cook') return APRON;
  if (pose === 'eat') return PLATE;
  if (pose === 'drink') return [...BLUSH, ...bottle(sleeveColor(look), look.skin)];
  if (pose === 'roof') return [...BLUSH, ...PINEAPPLE];
  return isTipsy(pose) ? BLUSH : [];
}

/** Moves a part from the head's corner into the frame and cuts off what does not fit. */
function intoFrame([x, y, width, height, color]: Part, headY: number): Part {
  const left = Math.max(0, x + HEAD_X);
  const top = Math.max(0, y + headY);
  const right = Math.min(FRAME_WIDTH, x + HEAD_X + width);
  const bottom = Math.min(FRAME_HEIGHT, y + headY + height);
  return [left, top, right - left, bottom - top, color];
}

/** Everything to draw for one person, from back to front, with their feet at the frame's bottom. */
export function partsOf(look: Look, pose: Pose): readonly Part[] {
  const person = dressFor(look, pose);
  const hair = HAIR[person.style](person.hair);
  const isReaching = hasArmsUp(pose);
  const headY = FRAME_HEIGHT - BODY_HEIGHT - person.leg;
  return [
    ...(hair.back ?? []),
    ...(isReaching ? [] : armsDown(person)),
    ...lowerBody(person, pose),
    ...upperBody(person),
    ...head(person),
    ...hair.front,
    ...(isReaching ? armsUp(person) : []),
    ...person.marks,
    ...person.face.flatMap((part) => facePart(part, person.hair)),
    ...person.faceMarks,
    ...propsFor(person, pose),
  ]
    .map((part) => intoFrame(part, headY))
    .filter(([, , width, height]) => width > 0 && height > 0);
}
