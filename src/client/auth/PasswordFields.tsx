import { useState } from 'react';
import { passwordProblem, suggestPassword, type PasswordProblem } from '../../shared/password.ts';
import { passwordType, ShowButton } from './ShowButton.tsx';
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

const NEW_PASSWORD = {
  autoComplete: 'new-password',
  autoCapitalize: 'none',
  spellCheck: false,
} as const;

type Props = {
  label?: string;
  value: NewPassword;
  onChange: (value: NewPassword) => void;
};

export function PasswordFields({ label = 'Password', value, onChange }: Props) {
  const [isVisible, setIsVisible] = useState(false);
  const [isSuggested, setIsSuggested] = useState(false);
  const field = { ...NEW_PASSWORD, type: passwordType(isVisible) };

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
          {...field}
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
          {...field}
          value={value.repeated}
          onChange={(event) => change({ ...value, repeated: event.target.value })}
        />
      </label>
      <div className="row">
        <button type="button" onClick={suggest}>
          Suggest one
        </button>
        <ShowButton what={label.toLowerCase()} isVisible={isVisible} onChange={setIsVisible} />
      </div>
    </>
  );
}
