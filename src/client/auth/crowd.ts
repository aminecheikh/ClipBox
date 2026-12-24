export type Sides<Someone> = {
  above: Someone[];
  left: Someone[];
  right: Someone[];
  below: Someone[];
};

const SIDE_SHARE = 0.2;
const MOST_BESIDE = 4;

/** Stands everybody around the logo, in the order they came. */
export function around<Someone>(crowd: readonly Someone[]): Sides<Someone> {
  const beside = Math.min(Math.round(crowd.length * SIDE_SHARE), MOST_BESIDE);
  const above = Math.ceil((crowd.length - beside * 2) / 2);
  return {
    above: crowd.slice(0, above),
    left: crowd.slice(above, above + beside),
    right: crowd.slice(above + beside, above + beside * 2),
    below: crowd.slice(above + beside * 2),
  };
}
