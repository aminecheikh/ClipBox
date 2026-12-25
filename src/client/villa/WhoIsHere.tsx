import type { Place } from '../../scenes/villa/routine.ts';
import type { Character } from '../../shared/schemas.ts';
import { Dialog } from '../Dialog.tsx';
import { Portrait } from '../people/Portrait.tsx';
import { activityLabel } from './sayings.ts';

type Props = {
  characters: readonly Character[];
  myId: string;
  places: readonly Place[];
  onClose: () => void;
};

/** The villa in words, for everybody who cannot see it or cannot find somebody in it. */
export function WhoIsHere({ characters, myId, places, onClose }: Props) {
  const doing = (id: string) => {
    const place = places.find(({ key }) => key === id);
    return place ? activityLabel(place.activity) : 'having a nap inside';
  };
  return (
    <Dialog label="Who's here" className="list" onClose={onClose}>
      <div className="inside">
        <div className="title">
          <h2>Who's here</h2>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
        <ul>
          {characters.map(({ id, name, look }) => (
            <li key={id}>
              <Portrait look={look} label="" />
              <div>
                <b>
                  <bdi>{name}</bdi>
                  {id === myId && ' (you)'}
                </b>
                <span>{doing(id)}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}
