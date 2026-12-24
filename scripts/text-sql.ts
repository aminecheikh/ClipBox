/** Commands for the terminal take no bound values. As hex, nothing typed can become SQL. */
export function sqlText(value: string): string {
  const hex = Array.from(new TextEncoder().encode(value), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  return `CAST(X'${hex}' AS TEXT)`;
}
