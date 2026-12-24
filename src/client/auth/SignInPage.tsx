import { useState } from 'react';
import type { Look } from '../../shared/look.ts';
import type { Person } from '../../shared/schemas.ts';
import { PageHeading } from '../PageHeading.tsx';
import { Portrait } from '../people/Portrait.tsx';
import { useLoad } from '../useLoad.ts';
import { Crew } from './Crew.tsx';
import { NameQuestion } from './NameQuestion.tsx';
import { SignInForm } from './SignInForm.tsx';

type Claim = { look: Look; name: string };
/** `tapped` is who they say they are. The villa has something to say about that. */
type Props = { onSignedIn: (person: Person, tapped: Look | null) => void };

/**
 * Tap yourself, say your name, then prove it. Nothing here says whether the character or the name
 * is right, because a stranger could try them all.
 */
export function SignInPage({ onSignedIn }: Props) {
  const { result } = useLoad<{ looks: Look[] }>('/crew');
  const [isSkipped, setIsSkipped] = useState(false);
  const [tapped, setTapped] = useState<Look | null>(null);
  const [claim, setClaim] = useState<Claim | null>(null);
  const looks = result?.ok ? result.data.looks : [];
  const isNobodyThere = result !== null && looks.length === 0;

  const startOver = () => {
    setIsSkipped(false);
    setTapped(null);
    setClaim(null);
  };

  if (claim || isSkipped || isNobodyThere) {
    return (
      <main className="box">
        <SignInForm onSignedIn={(person) => onSignedIn(person, claim?.look ?? null)}>
          <Claimed claim={claim} />
        </SignInForm>
        {!isNobodyThere && (
          <button type="button" onClick={startOver}>
            Back to everyone
          </button>
        )}
      </main>
    );
  }
  return (
    <>
      <Crew
        title="Find yourself and tap to come in"
        looks={looks}
        onTap={(index) => setTapped(looks[index] ?? null)}
      >
        <button type="button" className="quiet" onClick={() => setIsSkipped(true)}>
          Skip the game
        </button>
      </Crew>
      {tapped && (
        <NameQuestion
          look={tapped}
          onAnswer={(name) => setClaim({ look: tapped, name })}
          onClose={() => setTapped(null)}
        />
      )}
    </>
  );
}

function Claimed({ claim }: { claim: Claim | null }) {
  if (!claim) return <PageHeading>Welcome back</PageHeading>;
  return (
    <div className="who">
      <Portrait look={claim.look} label="" />
      <PageHeading>
        Hi <bdi>{claim.name}</bdi>! Prove it.
      </PageHeading>
    </div>
  );
}
