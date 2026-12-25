import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { VILLA } from '../../scenes/villa/layout.ts';
import type { View } from '../../scenes/villa/view.ts';
import { middleOfSight, scrollFor } from './stage.ts';

const HOUSE_X = 178;
const POOL_X = 572;

type Start = { startX: number; isStill: boolean };

/** Which part of the villa is in sight on a screen that is smaller than all of it. */
export function useTravel(
  box: RefObject<HTMLElement | null>,
  view: View | null,
  { startX, isStill }: Start,
) {
  const middle = useRef(startX);
  const [isNearPool, setIsNearPool] = useState(startX > VILLA.width / 2);

  // Only a new view moves the picture. Everything else is up to the person looking at it.
  useLayoutEffect(() => {
    const element = box.current;
    if (!element || !view) return;
    element.scrollLeft = scrollFor(middle.current, view, element);
    element.scrollTop = (element.scrollHeight - element.clientHeight) / 2;
  }, [box, view]);

  const onScroll = () => {
    if (!box.current || !view || view.isWhole) return;
    middle.current = middleOfSight(view, box.current);
    setIsNearPool(middle.current > VILLA.width / 2);
  };
  const go = () => {
    if (!box.current || !view) return;
    const left = scrollFor(isNearPool ? HOUSE_X : POOL_X, view, box.current);
    box.current.scrollTo({ left, behavior: isStill ? 'auto' : 'smooth' });
  };
  return { isNearPool, onScroll, go };
}
