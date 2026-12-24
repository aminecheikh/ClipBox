import { useState } from 'react';
import { passwordProblem, suggestPassword, type PasswordProblem } from '../../shared/password.ts';
import { WORDS } from './words.ts';

export type NewPassword = { password: string; repeated: string };

const PROBLEMS: Record<PasswordProblem, string> = {
  short: 'Make it at least 12 characters.',
  long: "That's too long. Keep it under 200 characters.",
  common: 'Everybody guesses that one. Try something sillier.',
};

export function newPasswordProblem({ password, repeated }: NewPassword): string | null {
  const problem = passwordProblem(password);
  if (problem) return PROBLEMS[problem];
  return password === repeated ? null : 'The two passwords are different.';
}

type Props = {
  label?: string;
  value: NewPassword;
  onChange: (value: NewPassword) => void;
};

export function PasswordFields({ label = 'Password', value, onChange }: Props) {
  const [isVisible, setIsVisible] = useState(false);
  const [isSuggested, setIsSuggested] = useState(false);
  const type = isVisible ? 'text' : 'password';

  const change = (next: NewPassword) => {
    setIsSuggested(false);
    onChange(next);
  };
  const suggest = () => {
    const password = suggestPassword(WORDS);
    onChange({ password, repeated: password });
    setIsVisible(true);
    setIsSuggested(true);
  };

  return (
    <>
      <label>
        {label}
        <input
          type={type}
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby="password-hint"
          value={value.password}
          onChange={(event) => change({ ...value, password: event.target.value })}
        />
      </label>
      <p id="password-hint" className="hint" aria-live="polite">
        {isSuggested
          ? 'Save this somewhere safe.'
          : 'At least 12 characters. A short silly sentence works well.'}
      </p>
      <label>
        Same password again
        <input
          type={type}
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          value={value.repeated}
          onChange={(event) => change({ ...value, repeated: event.target.value })}
        />
      </label>
      <div className="row">
        <button type="button" onClick={suggest}>
          Suggest one
        </button>
        <button type="button" onClick={() => setIsVisible(!isVisible)}>
          {isVisible ? 'Hide password' : 'Show password'}
        </button>
      </div>
    </>
  );
}
