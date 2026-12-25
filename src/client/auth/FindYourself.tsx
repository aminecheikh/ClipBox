import { useState, type SubmitEvent } from 'react';
import type { Look } from '../../shared/look.ts';
import type { CrewMember, Invited } from '../../shared/schemas.ts';
import { callApi } from '../api.ts';
import { messageFor } from './messages.ts';

type Props = { token: string; crew: CrewMember[]; onFound: (invited: Invited) => void };

/** Pick your character, then type your name. Only the right pair opens the password form. */
export function FindYourself({ token, crew, onFound }: Props) {
  const [characterId, setCharacterId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (!characterId) return setProblem('Tap your character first.');
    if (!name.trim()) return setProblem('Type your name too.');
    setIsBusy(true);
    const result = await callApi<{ invited: Invited }>('POST', '/links/claim', {
      token,
      characterId,
      name,
    });
    setIsBusy(false);
    if (result.ok) onFound(result.data.invited);
    else setProblem(messageFor(result.error, result));
  };

  return (
    <form onSubmit={(event) => void submit(event)} noValidate>
      <h1>Find yourself</h1>
      <div className="crew">
        {crew.map(({ id, look }, i) => (
          <button
            key={id}
            type="button"
            aria-label={`Character ${i + 1}`}
            aria-pressed={id === characterId}
            onClick={() => setCharacterId(id)}
          >
            <Figure look={look} />
          </button>
        ))}
      </div>
      <label>
        And you are...?
        <input dir="auto" value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <p role="alert" className="problem">
        {problem}
      </p>
      <button type="submit" className="main" disabled={isBusy}>
        That's me
      </button>
    </form>
  );
}

/** Hair, skin and clothes as blocks, enough to tell people apart. */
function Figure({ look }: { look: Look }) {
  return (
    <svg viewBox="0 0 8 14" width="32" height="56" aria-hidden="true">
      <rect x="1" y="0" width="6" height="3" fill={look.hair} />
      <rect x="2" y="2" width="4" height="3" fill={look.skin} />
      <rect x="1" y="5" width="6" height="5" fill={look.jacket ?? look.top} />
      <rect x="3" y="5" width="2" height="5" fill={look.top} />
      <rect x="2" y="10" width="4" height="4" fill={look.pants} />
    </svg>
  );
}
