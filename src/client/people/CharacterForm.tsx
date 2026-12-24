import { useId, useRef, useState, type SubmitEvent } from 'react';
import type { Profile } from '../../shared/profile.ts';
import type { Result } from '../api.ts';
import { messageFor } from '../auth/messages.ts';
import { profileProblem, toProfile, toText } from './profile-text.ts';

type Props = {
  person: Profile;
  linesLabel?: string;
  onSave: (profile: Profile) => Promise<Result<unknown>>;
  /** Everything on the page is saved. Not called if somebody typed on in the meantime. */
  onSaved?: () => void;
};

/** What was typed stays until it is saved, whatever happens. */
function useDraft({ person, onSave, onSaved }: Omit<Props, 'linesLabel'>) {
  const [draft, setDraft] = useState(() => toText(person));
  /** What is on the page at this moment, also while a save is on its way. */
  const latest = useRef(draft);
  const [isBusy, setIsBusy] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const show = (next: typeof draft) => {
    latest.current = next;
    setDraft(next);
  };
  const change = (next: Partial<typeof draft>) => {
    show({ ...latest.current, ...next });
    setIsSaved(false);
  };
  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    const wrong = profileProblem(draft);
    setProblem(wrong);
    if (wrong) return;
    const profile = toProfile(draft);
    setIsBusy(true);
    const result = await onSave(profile);
    setIsBusy(false);
    if (!result.ok) return setProblem(messageFor(result.error));
    if (latest.current !== draft) return;
    show(toText(profile));
    setIsSaved(true);
    onSaved?.();
  };

  return { draft, change, isBusy, isSaved, problem, submit };
}

/** Name and lines. */
export function CharacterForm({ linesLabel = 'My lines, one on each line', ...rest }: Props) {
  const { draft, change, isBusy, isSaved, problem, submit } = useDraft(rest);
  const hint = useId();

  return (
    <form onSubmit={(event) => void submit(event)} noValidate>
      <label>
        Name or nickname
        <input
          data-first
          dir="auto"
          autoComplete="off"
          value={draft.name}
          onChange={(event) => change({ name: event.target.value })}
        />
      </label>
      <label>
        {linesLabel}
        <textarea
          dir="auto"
          rows={4}
          aria-describedby={hint}
          value={draft.text}
          onChange={(event) => change({ text: event.target.value })}
        />
      </label>
      <p id={hint} className="hint">
        End a line with !!! and your character shouts it.
      </p>
      <p role="alert" className="problem">
        {problem}
      </p>
      <div className="row save">
        <button type="submit" className="main" disabled={isBusy}>
          Save
        </button>
        <p role="status">{isSaved && 'Saved!'}</p>
      </div>
    </form>
  );
}
