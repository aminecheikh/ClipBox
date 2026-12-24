export type Point = { readonly x: number; readonly y: number };
export type Activity =
  | ('polo' | 'float' | 'duck' | 'bomb' | 'lie' | 'sit' | 'tub' | 'cook' | 'eat' | 'table')
  | ('volley' | 'dance' | 'pet' | 'car' | 'house' | 'talk' | 'roof' | 'drink' | 'walk');
/** A place to walk through. A link goes both ways and is written down once. */
export type Waypoint = Point & { readonly links: readonly string[] };
/** A place to stay for a round. */
export type Spot = Waypoint & { readonly activity: Activity; readonly facesLeft?: boolean };

export type Route = { readonly points: readonly Point[]; readonly length: number };
export type RouteFinder = (from: string, to: string) => Route;
type Places = {
  paths: Readonly<Record<string, Waypoint>>;
  spots: Readonly<Record<string, Spot>>;
};
type Best = Map<string, { cost: number; before: string | null }>;

export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function neighboursOf(places: ReadonlyMap<string, Waypoint>): ReadonlyMap<string, string[]> {
  const pairs = [...places].flatMap(([id, { links }]) =>
    links.flatMap((other) => [
      [id, other],
      [other, id],
    ]),
  );
  return new Map(
    [...places.keys()].map((id) => [
      id,
      pairs.flatMap(([from, to]) => (from === id && to ? [to] : [])),
    ]),
  );
}

function stopsTo(to: string, best: Best): string[] {
  const before = best.get(to)?.before;
  return before ? [...stopsTo(before, best), to] : [to];
}

/** The shortest way between any two places, remembered after the first time. */
export function createRouteFinder({ paths, spots }: Places): RouteFinder {
  const places = new Map<string, Waypoint>([...Object.entries(paths), ...Object.entries(spots)]);
  const neighbours = neighboursOf(places);
  const known = new Map<string, Route>();
  const pointOf = (id: string): Point => {
    const place = places.get(id);
    if (!place) throw new Error(`There is no place called ${id}`);
    return { x: place.x, y: place.y };
  };

  function search(from: string, to: string): Route {
    const best: Best = new Map([[from, { cost: 0, before: null }]]);
    const open = new Set([from]);
    const costOf = (id: string) => best.get(id)?.cost ?? Infinity;
    while (open.size > 0) {
      const id = [...open].reduce((a, b) => (costOf(a) <= costOf(b) ? a : b));
      if (id === to) return { points: stopsTo(to, best).map(pointOf), length: costOf(to) };
      open.delete(id);
      for (const next of neighbours.get(id) ?? []) {
        const cost = costOf(id) + distance(pointOf(id), pointOf(next));
        if (cost >= costOf(next)) continue;
        best.set(next, { cost, before: id });
        open.add(next);
      }
    }
    throw new Error(`There is no way from ${from} to ${to}`);
  }

  return (from, to) => {
    const key = `${from}>${to}`;
    const route = known.get(key) ?? search(from, to);
    known.set(key, route);
    return route;
  };
}

/** Where somebody is after a share of the way, from 0 to 1, and whether they are going left. */
export function pointAlong(points: readonly Point[], share: number): Point & { goesLeft: boolean } {
  const legs = points.slice(1).map((end, i) => {
    const start = points[i] ?? end;
    return { start, end, length: distance(start, end) };
  });
  const startOf = (index: number) => legs.slice(0, index).reduce((sum, leg) => sum + leg.length, 0);
  const walked = share * startOf(legs.length);
  const found = legs.findIndex(({ length }, i) => walked <= startOf(i) + length);
  const index = found === -1 ? legs.length - 1 : found;
  const leg = legs[index];
  if (!leg) throw new Error('A way needs at least two points');
  const part = leg.length ? Math.min((walked - startOf(index)) / leg.length, 1) : 1;
  return {
    x: mix(leg.start.x, leg.end.x, part),
    y: mix(leg.start.y, leg.end.y, part),
    goesLeft: leg.end.x < leg.start.x,
  };
}
