import * as Crypto from 'expo-crypto';

import { secureSeedFromBytes } from './rng';

/** One secure seed per game. Tests never need this; they pass a seed in. */
export function secureSeed(): number {
  return secureSeedFromBytes(Crypto.getRandomBytes(4));
}
