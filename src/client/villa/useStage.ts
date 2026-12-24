import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { Place } from '../../scenes/villa/routine.ts';
import type { VillaScene } from '../../scenes/villa/scene.ts';
import type { View } from '../../scenes/villa/view.ts';
import { createClock } from './clock.ts';
import type { Said } from './speech.ts';
import { arrange } from './stage.ts';

const DRAWINGS_PER_SECOND = 12;
/** Nothing moves then, but the next round starts at some point. */
const STILL_DRAWINGS_PER_SECOND = 1;

type Input = {
  scene: VillaScene;
  view: View | null;
  isStill: boolean;
  myId: string;
  said: Said | null;
  box: RefObject<HTMLElement | null>;
  controls: RefObject<HTMLElement | null>;
  places: RefObject<readonly Place[]>;
};

/** Draws the villa again and again, and moves the buttons and the bubble along with everybody. */
export function useStage(input: Input) {
  const { scene, view, isStill, myId, said, box, controls, places } = input;
  const canvas = useRef<HTMLCanvasElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const shout = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [clock] = useState(createClock);

  const tick = useCallback(
    (seconds: number) => {
      const paint = canvas.current?.getContext('2d');
      if (!paint || !view || !box.current) return;
      places.current = scene.placesAt(seconds);
      const shouting = said?.isShouted ? said.key : undefined;
      scene.draw(paint, view, seconds, { me: myId, shouting });
      arrange(places.current, view, said, {
        ...{ box: box.current, controls: controls.current },
        ...{ bubble: bubble.current, shout: shout.current, buttons: buttons.current },
      });
    },
    [scene, view, myId, said, box, controls, places],
  );

  const pace = isStill ? STILL_DRAWINGS_PER_SECOND : DRAWINGS_PER_SECOND;
  useLayoutEffect(() => clock.start(tick, pace), [clock, tick, pace]);
  return { canvas, bubble, shout, buttons };
}
