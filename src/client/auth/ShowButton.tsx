type Props = { what?: string; isVisible: boolean; onChange: (isVisible: boolean) => void };

/** Shows or hides what somebody types. `what` tells two of these on one page apart. */
export function ShowButton({ what = 'password', isVisible, onChange }: Props) {
  return (
    <button type="button" onClick={() => onChange(!isVisible)}>
      {isVisible ? 'Hide' : 'Show'} {what}
    </button>
  );
}

export const passwordType = (isVisible: boolean) => (isVisible ? 'text' : 'password');
