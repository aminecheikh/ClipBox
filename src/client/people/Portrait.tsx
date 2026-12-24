import { useLayoutEffect, useRef } from 'react';
import { FRAME_HEIGHT, FRAME_WIDTH } from '../../scenes/characters/parts.ts';
import { createWardrobe } from '../../scenes/characters/sprites.ts';
import type { Look } from '../../shared/look.ts';

/** An empty label hides the picture from screen readers, for when the text beside it says enough. */
type Props = { look: Look; label: string };

export function Portrait({ look, label }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const paint = canvas.current?.getContext('2d');
    if (!paint) return;
    paint.clearRect(0, 0, FRAME_WIDTH, FRAME_HEIGHT);
    paint.drawImage(createWardrobe(look)('stand'), 0, 0);
  }, [look]);

  return (
    <canvas
      ref={canvas}
      className="portrait"
      width={FRAME_WIDTH}
      height={FRAME_HEIGHT}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    />
  );
}
