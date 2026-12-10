/** Returns a number in [0, 1). */
export type Rng = () => number;

/**
 * Mulberry32. Same seed, same sequence, so game-logic tests stay deterministic.
 * The app seeds it from a secure random source once per game.
 */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function constantRng(value: number): Rng {
  return () => value;
}

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const next = items.slice();
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const swap = next[i] as T;
    next[i] = next[j] as T;
    next[j] = swap;
  }
  return next;
}

export function secureSeedFromBytes(bytes: Uint8Array): number {
  if (bytes.length < 4) {
    throw new Error('Need 4 bytes to seed the game');
  }
  return ((bytes[0] ?? 0) | ((bytes[1] ?? 0) << 8) | ((bytes[2] ?? 0) << 16) | ((bytes[3] ?? 0) << 24)) >>> 0;
}
