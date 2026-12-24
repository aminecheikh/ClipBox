import { useEffect, useMemo, useRef, useState } from 'react';
import type { Place } from '../../scenes/villa/routine.ts';
import type { Character } from '../../shared/schemas.ts';
import type { Greeting } from './guests.ts';
import { announce, answerOf, nameIn, saidNow, smallTalk, waitAfter, type Talk } from './speech.ts';

type Input = {
  guests: readonly Character[];
  greeting: Greeting | null;
  /** Who can be seen right now. */
  listInSight: () => readonly Place[];
};

/** Who says what. Somebody in sight has something to say every few seconds. */
export function useSpeech({ guests, greeting, listInSight }: Input) {
  const [talk, setTalk] = useState<Talk | null>(greeting && { ...greeting, isAnswer: true });
  const [pointed, setPointed] = useState<string | null>(null);
  const [heard, setHeard] = useState(
    greeting ? announce(nameIn(guests, greeting.key), greeting.line) : '',
  );
  const taps = useRef<Readonly<Record<string, number>>>({});

  useEffect(() => {
    const timer = setTimeout(
      () => setTalk(smallTalk(listInSight(), guests, talk)),
      waitAfter(talk),
    );
    return () => clearTimeout(timer);
  }, [talk, guests, listInSight]);

  const ask = (place: Place) => {
    const count = taps.current[place.key] ?? 0;
    taps.current = { ...taps.current, [place.key]: count + 1 };
    const answer = answerOf(place, guests, count);
    setPointed(null);
    setTalk(answer);
    setHeard(announce(nameIn(guests, answer.key), answer.line));
  };

  const said = useMemo(() => saidNow({ talk, pointed, guests }), [talk, pointed, guests]);
  return { said, heard, ask, setPointed, setHeard };
}
