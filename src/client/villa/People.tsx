import type { MouseEvent, RefObject } from 'react';
import { CAT_KEY } from '../../scenes/villa/scene.ts';
import type { Character } from '../../shared/schemas.ts';

type Props = {
  guests: readonly Character[];
  myId: string;
  buttons: RefObject<Map<string, HTMLButtonElement>>;
  onTap: (event: MouseEvent, key: string) => void;
  /** Whose name to show, because a mouse or the keyboard is on them. */
  onPoint: (key: string | null) => void;
};

/** A clear button over everybody in the scene, and one over the cat. The villa moves them along. */
export function People({ guests, myId, buttons, onTap, onPoint }: Props) {
  const everybody = [
    ...guests.map(({ id, name }) => ({ key: id, label: id === myId ? `${name} (you)` : name })),
    { key: CAT_KEY, label: 'The cat' },
  ];
  return everybody.map(({ key, label }) => (
    <button
      key={key}
      ref={(button) => {
        if (button) buttons.current.set(key, button);
        return () => {
          buttons.current.delete(key);
        };
      }}
      type="button"
      className="person"
      aria-label={label}
      onClick={(event) => onTap(event, key)}
      onPointerEnter={({ pointerType }) => pointerType === 'mouse' && onPoint(key)}
      onPointerLeave={() => onPoint(null)}
      onFocus={({ target }) => target.matches(':focus-visible') && onPoint(key)}
      onBlur={() => onPoint(null)}
    />
  ));
}
