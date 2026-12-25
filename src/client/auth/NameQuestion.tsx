import { useId, useState, type SubmitEvent } from 'react';
import type { Look } from '../../shared/look.ts';
import { Dialog } from '../Dialog.tsx';
import { Portrait } from '../people/Portrait.tsx';

type Props = {
  look: Look;
  isBusy?: boolean;
  problem?: string | null;
  onAnswer: (name: string) => void;
  onClose: () => void;
};

const QUESTION = 'And you are...?';
const LONGEST_ANSWER = 100;

/** The tapped character asks for a name. */
export function NameQuestion({ look, isBusy = false, problem = null, onAnswer, onClose }: Props) {
  const [name, setName] = useState('');
  const [isEmpty, setIsEmpty] = useState(false);
  const field = useId();

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const answer = name.trim();
    setIsEmpty(!answer);
    if (answer) onAnswer(answer);
  };

  return (
    <Dialog label="Say your name" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="who">
          <Portrait look={look} label="" />
          <label htmlFor={field} className="speech">
            {QUESTION}
          </label>
        </div>
        <div className="inside">
          <input
            id={field}
            dir="auto"
            autoComplete="off"
            maxLength={LONGEST_ANSWER}
            placeholder="Your name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <p role="alert" className="problem">
            {isEmpty ? 'Type your name first.' : problem}
          </p>
          <div className="row">
            <button type="submit" className="main" disabled={isBusy}>
              That's me
            </button>
            <button type="button" onClick={onClose}>
              Pick somebody else
            </button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
