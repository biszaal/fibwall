import type { FibChance, Role } from './types';
import type { Rng } from './rng';

export function dealRole(rng: Rng, fibChance: FibChance): Role {
  return rng() < fibChance / 100 ? 'fib' : 'truth';
}
