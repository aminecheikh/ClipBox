import type { Place } from '../../scenes/villa/routine.ts';
import type { View } from '../../scenes/villa/view.ts';
import { bubbleSpot, buttonBox, nearestTo, toScreen, tubBox, type Box } from './overlay.ts';
import type { Said } from './speech.ts';

/** The part of the scene that is on the screen and not under the controls. */
function seenBox(box: HTMLElement, controls: HTMLElement | null): Box {
  const { scrollLeft: left, scrollTop, clientWidth: width, clientHeight } = box;
  // On a phone on its side the controls are under the scene instead of over it.
  const isOverScene = controls !== null && controls.offsetTop < clientHeight;
  const covered = isOverScene ? controls.offsetHeight : 0;
  return { left, top: scrollTop + covered, width, height: clientHeight - covered };
}

/** Everybody who can be seen right now. */
export function inSight(places: readonly Place[], view: View, box: HTMLElement): Place[] {
  const { scrollLeft, clientWidth } = box;
  return places.filter((place) => {
    const x = toScreen(place, view).x - scrollLeft;
    return !place.isHidden && x > 0 && x < clientWidth;
  });
}

type Press = { detail: number; clientX: number; clientY: number };
type Scene = { places: readonly Place[]; view: View; box: HTMLElement };

/** Who a tap is meant for. A press on the keyboard is not anywhere on the screen. */
export function keyUnder(press: Press, key: string, { places, view, box }: Scene): string {
  if (press.detail === 0) return key;
  const { left, top } = box.getBoundingClientRect();
  const finger = {
    x: press.clientX - left + box.scrollLeft,
    y: press.clientY - top + box.scrollTop,
  };
  return nearestTo(finger, inSight(places, view, box), view) ?? key;
}

/** Which part of the villa is in the middle, counted in scene pixels, and how to get there. */
export const middleOfSight = (view: View, { scrollLeft, clientWidth }: HTMLElement): number =>
  (scrollLeft + clientWidth / 2) / view.scale - view.offsetX;
export const scrollFor = (x: number, view: View, { clientWidth }: HTMLElement): number =>
  toScreen({ x, y: 0 }, view).x - clientWidth / 2;

function move(element: HTMLElement, box: Partial<Box>): void {
  for (const [side, size] of Object.entries(box)) {
    element.style.setProperty(side, `${Math.round(size)}px`);
  }
}

/** Puts a bubble beside somebody, or hides it. */
function float(element: HTMLElement | null, beside: Box | null, seen: Box): void {
  if (!element) return;
  element.style.visibility = beside ? 'visible' : 'hidden';
  if (!beside) return;
  const size = { width: element.offsetWidth, height: element.offsetHeight };
  const { left, top, tail, isBelow } = bubbleSpot(beside, size, seen);
  move(element, { left, top });
  element.style.setProperty('--tail', `${Math.round(tail)}px`);
  element.classList.toggle('below', isBelow);
}

export type Parts = {
  box: HTMLElement;
  controls: HTMLElement | null;
  bubble: HTMLElement | null;
  shout: HTMLElement | null;
  buttons: ReadonlyMap<string, HTMLElement>;
};

/** Moves the buttons and bubbles to where everybody is now. */
export function arrange(
  places: readonly Place[],
  view: View,
  said: Said | null,
  { box, controls, bubble, shout, buttons }: Parts,
): void {
  const seen = seenBox(box, controls);
  const speaker = inSight(places, view, box).find(({ key }) => key === said?.key);
  float(bubble, speaker ? buttonBox(speaker, view) : null, seen);
  float(shout, tubBox(view), seen);
  for (const place of places) {
    const button = buttons.get(place.key);
    if (!button) continue;
    move(button, buttonBox(place, view));
    // Whoever stands further down is in front.
    button.style.zIndex = `${Math.round(place.y)}`;
  }
}
