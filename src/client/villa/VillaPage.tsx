import { useEffect, useMemo, useRef, useState } from 'react';
import type { Place } from '../../scenes/villa/routine.ts';
import type { Look } from '../../shared/look.ts';
import type { Villa } from '../../shared/schemas.ts';
import type { Failure, Result } from '../api.ts';
import { messageFor } from '../auth/messages.ts';
import { PageHeading } from '../PageHeading.tsx';
import { goTo } from '../route.ts';
import { useLoad } from '../useLoad.ts';
import { greetingFor, pickGuests } from './guests.ts';
import { sceneFor } from './scene-cache.ts';
import { useReducedMotion } from './useReducedMotion.ts';
import './villa.css';
import { VillaView } from './VillaView.tsx';
import { WhoIsHere } from './WhoIsHere.tsx';

type Props = {
  /** Who they tapped on the way in, if they played the game. */
  tapped: Look | null;
  onGreeted: () => void;
  /** Owners also get the page with everybody's accounts. */
  isOwner: boolean;
};

const NOBODY: Villa = {
  me: { characterId: '', role: 'friend' },
  characters: [],
  words: { tub: null },
};

/** Who is in the villa, what they say first, and the drawing of it all. */
function useCast(result: Result<Villa> | null, tapped: Look | null) {
  const isStill = useReducedMotion();
  const [atTheGate] = useState(tapped);
  // Without an answer the villa is empty, but it is there.
  const villa = result?.ok ? result.data : NOBODY;
  const myId = villa.me.characterId;

  const { greeting, guests } = useMemo(() => {
    const greeting = greetingFor(atTheGate, villa.characters, myId);
    const alwaysIn = greeting ? [myId, greeting.key] : [myId];
    return { greeting, guests: pickGuests(villa.characters, alwaysIn) };
  }, [atTheGate, villa, myId]);
  const scene = useMemo(() => {
    const people = guests.map(({ id, look }) => ({ key: id, look }));
    return result && sceneFor({ people, tubSign: villa.words.tub, isStill });
  }, [result, guests, villa, isStill]);
  return { villa, myId, greeting, guests, scene, isStill };
}

export default function VillaPage({ tapped, onGreeted, isOwner }: Props) {
  const { result, reload } = useLoad<Villa>('/villa');
  const { villa, myId, scene, ...cast } = useCast(result, tapped);
  const places = useRef<readonly Place[]>([]);
  const [isListOpen, setIsListOpen] = useState(false);

  useEffect(onGreeted, []);

  return (
    <main className="villa">
      <PageHeading className="unseen">The villa</PageHeading>
      {scene ? (
        <VillaView
          key={myId}
          {...{ ...cast, scene, myId }}
          tubWord={villa.words.tub}
          places={places}
        />
      ) : (
        <p className="plank notice">Opening the gate...</p>
      )}
      {result && !result.ok && <NobodyCame error={result.error} onTryAgain={reload} />}
      <nav aria-label="Villa">
        <button type="button" onClick={() => setIsListOpen(true)}>
          Who's here
        </button>
        {isOwner && (
          <button type="button" onClick={() => goTo('friends')}>
            Friends
          </button>
        )}
        <button type="button" className="main" onClick={() => goTo('me')}>
          My character
        </button>
      </nav>
      {isListOpen && (
        <WhoIsHere
          characters={villa.characters}
          myId={myId}
          places={places.current}
          onClose={() => setIsListOpen(false)}
        />
      )}
    </main>
  );
}

type NobodyCameProps = { error: Failure['error']; onTryAgain: () => void };

function NobodyCame({ error, onTryAgain }: NobodyCameProps) {
  return (
    <div className="plank notice">
      <p role="alert">{messageFor(error)}</p>
      <button type="button" className="main" onClick={onTryAgain}>
        Try again
      </button>
    </div>
  );
}
