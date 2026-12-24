/** Takes the same time wherever the first difference is, so timing gives nothing away. */
export function sameHash(a: string, b: string): boolean {
  const [left, right] = [a, b].map((text) => new TextEncoder().encode(text));
  if (!left || !right || left.byteLength !== right.byteLength) return false;
  return crypto.subtle.timingSafeEqual(left, right);
}
