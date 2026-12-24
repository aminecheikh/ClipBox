import type { ReactNode } from 'react';
import type { Look } from '../../shared/look.ts';
import { Logo } from '../Logo.tsx';
import { PageHeading } from '../PageHeading.tsx';
import { Portrait } from '../people/Portrait.tsx';
import { around } from './crowd.ts';
import './crew.css';

type Props = {
  title: string;
  looks: readonly Look[];
  onTap: (index: number) => void;
  children?: ReactNode;
};

/** The logo with everybody around it. Nobody has a name here, only a number. */
export function Crew({ title, looks, onTap, children }: Props) {
  const { above, left, right, below } = around(looks.map((look, index) => ({ look, index })));
  const side = (name: string, people: typeof above) => (
    <div className={`side ${name}`}>
      {people.map(({ look, index }) => (
        <button
          key={index}
          type="button"
          className="friend"
          aria-label={`Character ${index + 1}`}
          onClick={() => onTap(index)}
        >
          <Portrait look={look} label="" />
        </button>
      ))}
    </div>
  );

  return (
    <main className="front-door">
      <header>
        <PageHeading className="plank">{title}</PageHeading>
        {children}
      </header>
      <div className="crew">
        {side('above', above)}
        {side('left', left)}
        <Logo />
        {side('right', right)}
        {side('below', below)}
      </div>
    </main>
  );
}
