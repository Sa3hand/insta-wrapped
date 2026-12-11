/** The guess game's three choices: the real #1, the #2 and the last of the top 5, in an order fixed by the seed. */
export function guessChoices(names: string[], seed: number): string[] | null {
  if (names.length < 3) return null;
  const base = [names[1], names[0], names[names.length - 1]];
  const k = ((seed % 3) + 3) % 3;
  return [...base.slice(k), ...base.slice(0, k)];
}
