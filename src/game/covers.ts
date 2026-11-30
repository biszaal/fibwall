import type { ObjectItem } from './types';
import { GameError } from './types';
import type { Rng } from './rng';
import { shuffle } from './rng';

export function suggestCovers(
  objects: readonly ObjectItem[],
  realObjectId: string,
  rng: Rng,
  count = 3,
): ObjectItem[] {
  const real = objects.find((item) => item.id === realObjectId);
  if (!real) {
    throw new GameError('That object is not in the pack');
  }
  const pool = objects.filter((item) => item.familyId === real.familyId && item.id !== real.id);
  if (pool.length < count) {
    throw new GameError('That family is too small for cover suggestions');
  }
  return shuffle(rng, pool).slice(0, count);
}
