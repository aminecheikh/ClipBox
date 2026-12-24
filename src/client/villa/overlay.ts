import type { Place } from '../../scenes/villa/routine.ts';
import type { View } from '../../scenes/villa/view.ts';

/** In screen pixels, counted from the top left corner of the scene. */
export type Box = { left: number; top: number; width: number; height: number };
type Point = { x: number; y: number };
type Size = Pick<Box, 'width' | 'height'>;
type Standing = Pick<Place, 'x' | 'y' | 'height'>;

const SMALLEST_TAP = 40;
const PERSON_WIDTH = 19;
const TUB = { x: 316, y: 139, width: 66, height: 72 };
const EDGE = 6;
/** Leaves room for the small arrow over your own character. */
const OVER_HEAD = 12;
const UNDER_FEET = 10;
/** The tail does not fit closer to the corner of a bubble. */
const CORNER = 14;

export const toScreen = ({ x, y }: Point, { offsetX, offsetY, scale }: View): Point => ({
  x: (x + offsetX) * scale,
  y: (y + offsetY) * scale,
});

const middleOf = ({ x, y, height }: Standing, view: View): Point =>
  toScreen({ x, y: y - height / 2 }, view);

/** The hot tub with its sign. */
export function tubBox(view: View): Box {
  const { x: left, y: top } = toScreen(TUB, view);
  return { left, top, width: TUB.width * view.scale, height: TUB.height * view.scale };
}

/** The button over somebody. It is larger than they are when they are too small to tap. */
export function buttonBox(place: Standing, view: View): Box {
  const middle = middleOf(place, view);
  const width = Math.max(SMALLEST_TAP, PERSON_WIDTH * view.scale);
  const height = Math.max(SMALLEST_TAP, place.height * view.scale);
  return { left: middle.x - width / 2, top: middle.y - height / 2, width, height };
}

/** Large buttons overlap when everybody is small, so the closest one counts. */
export function nearestTo<Someone extends Standing & { key: string }>(
  finger: Point,
  places: readonly Someone[],
  view: View,
): string | null {
  const distances = places.map((place) => {
    const { x, y } = middleOf(place, view);
    return { key: place.key, distance: Math.hypot(x - finger.x, y - finger.y) };
  });
  const [nearest] = distances.sort((a, b) => a.distance - b.distance);
  return nearest?.key ?? null;
}

const clamp = (value: number, least: number, most: number) =>
  Math.max(least, Math.min(value, most));

export type BubbleSpot = {
  left: number;
  top: number;
  /** Where the tail is, counted from the left side of the bubble. */
  tail: number;
  isBelow: boolean;
};

/** Over the head if there is room, otherwise under the feet, and always inside what is in sight. */
export function bubbleSpot(person: Box, bubble: Size, seen: Box): BubbleSpot {
  const right = seen.left + seen.width - bubble.width - EDGE;
  const lowest = seen.top + seen.height - bubble.height - EDGE;
  const highest = seen.top + EDGE;
  const above = person.top - bubble.height - OVER_HEAD;
  const isBelow = above < highest;
  const middle = person.left + person.width / 2;
  const left = clamp(middle - bubble.width / 2, seen.left + EDGE, right);
  return {
    left,
    top: clamp(isBelow ? person.top + person.height + UNDER_FEET : above, highest, lowest),
    tail: clamp(middle - left, CORNER, bubble.width - CORNER),
    isBelow,
  };
}
