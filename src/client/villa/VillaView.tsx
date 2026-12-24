import { useCallback, useRef, useState, type MouseEvent, type RefObject } from 'react';
import type { Place } from '../../scenes/villa/routine.ts';
import type { VillaScene } from '../../scenes/villa/scene.ts';
import type { ViewMode } from '../../scenes/villa/view.ts';
import type { Character } from '../../shared/schemas.ts';
import { Bubble } from './Bubble.tsx';
import type { Greeting } from './guests.ts';
import { HotTub, useShout } from './HotTub.tsx';
import { People } from './People.tsx';
import { inSight, keyUnder } from './stage.ts';
import { useDrag } from './useDrag.ts';
import { useSpeech } from './useSpeech.ts';
import { useStage } from './useStage.ts';
import { useTravel } from './useTravel.ts';
import { useView } from './useView.ts';

type Props = {
  scene: VillaScene;
  guests: readonly Character[];
  greeting: Greeting | null;
  myId: string;
  isStill: boolean;
  /** The word on the sign over the hot tub. */
  tubWord: string | null;
  /** Kept up to date, for the list of who is here. */
  places: RefObject<readonly Place[]>;
};

/** The pool, for when there is nobody to look at. */
const NICE_VIEW_X = 572;

function useVilla({ scene, guests, greeting, myId, isStill, places }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<ViewMode>('auto');
  const [startX] = useState(() => {
    const first = greeting?.key ?? myId;
    return scene.placesAt(0).find(({ key }) => key === first)?.x ?? NICE_VIEW_X;
  });
  const view = useView(box, mode);
  const listInSight = useCallback(
    () => (box.current && view ? inSight(places.current, view, box.current) : []),
    [view, places],
  );
  const speech = useSpeech({ guests, greeting, listInSight });
  const { said } = speech;
  const stage = useStage({ scene, view, isStill, myId, said, box, controls, places });
  const travel = useTravel(box, view, { startX, isStill });
  const tap = (event: MouseEvent, key: string) => {
    if (!box.current || !view) return;
    const tapped = keyUnder(event, key, { places: places.current, view, box: box.current });
    const place = places.current.find((one) => one.key === tapped);
    if (place) speech.ask(place);
  };
  return { box, controls, view, setMode, tap, speech, stage, travel };
}

/** The living villa with everything you can tap in it. */
export function VillaView(props: Props) {
  const { guests, myId, tubWord } = props;
  const { box, controls, view, setMode, tap, speech, stage, travel } = useVilla(props);
  const { isDragging, handlers } = useDrag(box);
  const { isLoud, shout } = useShout();
  const isWhole = view?.isWhole ?? false;
  const looks = ['villa-view', isWhole && 'whole', isDragging && 'dragging'].filter(Boolean);
  const size = view && { width: view.width * view.scale, height: view.height * view.scale };

  const tapTub = () => {
    shout();
    speech.setHeard(`${tubWord}!`);
  };
  return (
    <>
      <div ref={box} className={looks.join(' ')} onScroll={travel.onScroll} {...handlers}>
        {view && size && (
          <div className="stage" style={size}>
            <canvas ref={stage.canvas} className="scene" width={view.width} height={view.height} />
            {tubWord && (
              <HotTub {...{ view, isLoud }} ref={stage.shout} word={tubWord} onTap={tapTub} />
            )}
            <People
              {...{ guests, myId }}
              buttons={stage.buttons}
              onTap={tap}
              onPoint={speech.setPointed}
            />
            <Bubble ref={stage.bubble} said={speech.said} />
          </div>
        )}
      </div>
      <div ref={controls} className="controls">
        {!isWhole && (
          <button type="button" onClick={travel.go}>
            {travel.isNearPool ? 'Go to the house' : 'Go to the pool'}
          </button>
        )}
        <button type="button" onClick={() => setMode(isWhole ? 'close' : 'whole')}>
          {isWhole ? 'Look closer' : 'See everything'}
        </button>
      </div>
      <p role="status" className="unseen">
        {speech.heard}
      </p>
    </>
  );
}
