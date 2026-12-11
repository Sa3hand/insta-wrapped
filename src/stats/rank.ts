export type Ranked = { name: string; count: number }[];

const byName = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Sorted by count descending, then name ascending, keeping the first n. */
export function rank(counts: Map<string, number>, n: number): Ranked {
  return [...counts]
    .sort(([an, ac], [bn, bc]) => bc - ac || byName(an, bn))
    .slice(0, n)
    .map(([name, count]) => ({ name, count }));
}

export function tally<T>(items: Iterable<T>, key: (item: T) => string | undefined): Map<string, number> {
  const m = new Map<string, number>();
  for (const it of items) {
    const k = key(it);
    if (k !== undefined) m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

/** The entry with the highest count; ties go to the smallest key (the earliest day or month). */
export function busiest(counts: Map<string, number>): { key: string; count: number } {
  let best = { key: '', count: 0 };
  for (const [key, count] of [...counts].sort(([a], [b]) => byName(a, b))) if (count > best.count) best = { key, count };
  return best;
}

export const round1 = (x: number): number => Math.round(x * 10) / 10;
