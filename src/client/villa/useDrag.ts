import { useState, type PointerEvent, type RefObject, type SyntheticEvent } from 'react';
import { createGrab } from './grab.ts';

export function useDrag(box: RefObject<HTMLElement | null>) {
  const [grab] = useState(createGrab);
  const [isDragging, setIsDragging] = useState(false);
  const letGo = () => {
    grab.letGo();
    setIsDragging(false);
  };
  const handlers = {
    onPointerDown: (event: PointerEvent) => box.current && grab.press(box.current, event),
    onPointerMove: (event: PointerEvent) => {
      if (box.current && grab.pull(box.current, event)) setIsDragging(true);
    },
    onPointerUp: letGo,
    onPointerCancel: letGo,
    onClickCapture: (event: SyntheticEvent) => {
      if (grab.wasPull()) event.stopPropagation();
    },
  };
  return { isDragging, handlers };
}
