import type { Ref } from 'react';
import type { Said } from './speech.ts';

/** The stage puts it in its place. Screen readers get the answers as a message instead. */
export function Bubble({ ref, said }: { ref: Ref<HTMLDivElement>; said: Said | null }) {
  if (!said) return null;
  const { name, line, isShouted, isAngry } = said;
  const classes = ['bubble', isShouted && 'shouted', isAngry && 'angry'].filter(Boolean);
  return (
    <div ref={ref} className={classes.join(' ')} aria-hidden="true">
      {name && <b dir="auto">{name}</b>}
      {line && <span dir="auto">{line}</span>}
    </div>
  );
}
