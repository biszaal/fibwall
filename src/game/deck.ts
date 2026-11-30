import type { DeckState } from './types';
import { GameError } from './types';
import type { Rng } from './rng';
import { shuffle } from './rng';

export function freshDeck(ids: readonly string[], rng: Rng): DeckState {
  if (ids.length === 0) {
    throw new GameError('Cannot deal from an empty pack');
  }
  return { draw: shuffle(rng, ids), discard: [] };
}

/**
 * Draw the next card. A card is not dealt again until every other card in the
 * pack has been used. The drawn card goes onto the discard pile.
 */
export function drawFrom(deck: DeckState, rng: Rng): { deck: DeckState; id: string } {
  let draw = deck.draw;
  let discard = deck.discard;
  if (draw.length === 0) {
    if (discard.length === 0) {
      throw new GameError('Cannot deal from an empty pack');
    }
    draw = shuffle(rng, discard);
    discard = [];
  }
  const id = draw[0];
  if (!id) {
    throw new GameError('Cannot deal from an empty pack');
  }
  return {
    id,
    deck: { draw: draw.slice(1), discard: [...discard, id] },
  };
}
