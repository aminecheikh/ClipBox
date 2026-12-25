import { useLayoutEffect, useRef } from 'react';
import { drawLogo, LOGO_HEIGHT, LOGO_WIDTH } from '../scenes/logo.ts';

/** The word CLIPBOX on beach towels. */
export function Logo() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const paint = canvas.current?.getContext('2d');
    if (paint) drawLogo(paint, 0, 0);
  }, []);
  return (
    <canvas
      ref={canvas}
      className="logo"
      width={LOGO_WIDTH}
      height={LOGO_HEIGHT}
      role="img"
      aria-label="ClipBox"
    />
  );
}
