import { useLayoutEffect, useMemo, useState, type RefObject } from 'react';
import { fitView, type Screen, type View, type ViewMode } from '../../scenes/villa/view.ts';

/** How the villa fits its part of the page. Null until that part has been measured. */
export function useView(box: RefObject<HTMLElement | null>, mode: ViewMode): View | null {
  const [screen, setScreen] = useState<Screen | null>(null);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = element;
      setScreen({ width, height, density: window.devicePixelRatio });
    };
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(element);
    return () => watcher.disconnect();
  }, [box]);

  return useMemo(() => screen && fitView(screen, mode), [screen, mode]);
}
