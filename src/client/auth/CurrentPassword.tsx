import { useState } from 'react';
import { passwordType, ShowButton } from './ShowButton.tsx';

type Props = {
  label?: string;
  what?: string;
  isFirst?: boolean;
  value: string;
  onChange: (value: string) => void;
};

/** The password somebody already has. */
export function CurrentPassword({ label = 'Password', what, isFirst, value, onChange }: Props) {
  const [isVisible, setIsVisible] = useState(false);
  return (
    <>
      <label>
        {label}
        <input
          data-first={isFirst}
          type={passwordType(isVisible)}
          autoComplete="current-password"
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      <div className="row">
        <ShowButton what={what} isVisible={isVisible} onChange={setIsVisible} />
      </div>
    </>
  );
}
