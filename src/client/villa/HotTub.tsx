import { useEffect, useState, type CSSProperties, type Ref } from 'react';
import type { View } from '../../scenes/villa/view.ts';
import { tubBox } from './overlay.ts';

const SHOUT_MS = 2_600;

/** Shows the word on the sign for a moment. */
export function useShout() {
  const [shouts, setShouts] = useState(0);
  const [isLoud, setIsLoud] = useState(false);

  useEffect(() => {
    if (!isLoud) return;
    const timer = setTimeout(() => setIsLoud(false), SHOUT_MS);
    return () => clearTimeout(timer);
  }, [isLoud, shouts]);

  const shout = () => {
    setShouts((count) => count + 1);
    setIsLoud(true);
  };
  return { isLoud, shout };
}

type Props = {
  view: View;
  word: string;
  isLoud: boolean;
  ref: Ref<HTMLDivElement>;
  onTap: () => void;
};

/** The tub is a button, and its word comes out in big letters. */
export function HotTub({ view, word, isLoud, ref, onTap }: Props) {
  return (
    <>
      <button
        type="button"
        className="person"
        aria-label="The hot tub"
        style={tubBox(view)}
        onClick={onTap}
      />
      {isLoud && (
        <div ref={ref} className="shout" aria-hidden="true">
          {Array.from(`${word}!`, (letter, n) => (
            <span key={n} style={{ '--n': n } as CSSProperties}>
              {letter}
            </span>
          ))}
        </div>
      )}
    </>
  );
}
