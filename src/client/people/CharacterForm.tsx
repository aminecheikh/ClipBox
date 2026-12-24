import { useId, useState, type SubmitEvent } from 'react';
import type { Profile } from '../../shared/profile.ts';
import type { Result } from '../api.ts';
import { messageFor } from '../auth/messages.ts';
import { profileProblem, toProfile, toText } from './profile-text.ts';

type Props = {
  person: Profile;
  linesLabel?: string;
  onSave: (profile: Profile) => Promise<Result<unknown>>;
};

/** What was typed stays until it is saved, whatever happens. */
function useDraft({ person, onSave }: Pick<Props, 'person' | 'onSave'>) {
  const [draft, setDraft] = useState(() => toText(person));
  const [isBusy, setIsBusy] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const change = (next: Partial<typeof draft>) => {
    setDraft({ ...draft, ...next });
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
    setIsSaved(result.ok);
    if (result.ok) setDraft(toText(profile));
    else setProblem(messageFor(result.error));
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
