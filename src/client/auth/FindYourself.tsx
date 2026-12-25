import { useState } from 'react';
import type { CrewMember, Invited } from '../../shared/schemas.ts';
import { callApi } from '../api.ts';
import { Crew } from './Crew.tsx';
import { messageFor } from './messages.ts';
import { NameQuestion } from './NameQuestion.tsx';

type Props = { token: string; crew: CrewMember[]; onFound: (invited: Invited) => void };

/** Tap your character, then say your name. Only the right pair opens the password form. */
export function FindYourself({ token, crew, onFound }: Props) {
  const [tapped, setTapped] = useState<CrewMember | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const tap = (member: CrewMember | null) => {
    setProblem(null);
    setTapped(member);
  };
  const claim = async (characterId: string, name: string) => {
    setIsBusy(true);
    setProblem(null);
    const proof = { token, characterId, name };
    const result = await callApi<{ invited: Invited }>('POST', '/links/claim', proof);
    setIsBusy(false);
    if (result.ok) onFound(result.data.invited);
    else setProblem(messageFor(result.error, result));
  };

  return (
    <>
      <Crew
        title="Find yourself"
        looks={crew.map(({ look }) => look)}
        onTap={(index) => tap(crew[index] ?? null)}
      />
      {tapped && (
        <NameQuestion
          look={tapped.look}
          isBusy={isBusy}
          problem={problem}
          onAnswer={(name) => void claim(tapped.id, name)}
          onClose={() => tap(null)}
        />
      )}
    </>
  );
}
