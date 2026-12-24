type Props = { isBusy: boolean; problem: string | null };

export function FormEnd({ isBusy, problem }: Props) {
  return (
    <>
      <p role="alert" className="problem">
        {problem}
      </p>
      <button type="submit" className="main" disabled={isBusy}>
        {isBusy ? 'Opening the gate...' : 'Come in'}
      </button>
    </>
  );
}
