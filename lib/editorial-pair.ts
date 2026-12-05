export function editorialPairFor<T extends { a: string; b: string }>(requested: string[], pairs: readonly T[]): T | undefined {
  if (requested.length !== 2) return undefined;
  const [a, b] = requested;
  if (!a || !b || a === b) return undefined;
  return pairs.find((pair) => (pair.a === a && pair.b === b) || (pair.a === b && pair.b === a));
}
