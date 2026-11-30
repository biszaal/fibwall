import type { Award, Player, Role, Verdict } from './types';

export interface ScorePairInput {
  hiderId: string;
  askerId: string;
  role: Role;
  verdict: Verdict;
  namedRealObject: boolean;
}

/**
 * Each asker is scored on their own. A correct call is +1 to the asker.
 * A fib they believe is +1 to the hider. Naming the real object is +1 to the asker.
 */
export function scorePair(input: ScorePairInput): Award[] {
  const awards: Award[] = [];
  if (input.role === input.verdict) {
    awards.push({
      playerId: input.askerId,
      points: 1,
      reason: 'correct',
      askerId: input.askerId,
      hiderId: input.hiderId,
    });
  }
  if (input.role === 'fib' && input.verdict === 'truth') {
    awards.push({
      playerId: input.hiderId,
      points: 1,
      reason: 'fooled',
      askerId: input.askerId,
      hiderId: input.hiderId,
    });
  }
  if (input.namedRealObject) {
    awards.push({
      playerId: input.askerId,
      points: 1,
      reason: 'bonus',
      askerId: input.askerId,
      hiderId: input.hiderId,
    });
  }
  return awards;
}

export interface RankedScore {
  place: number;
  id: string;
  name: string;
  score: number;
}

/** Equal scores share a place. Names break remaining ties for display only. */
export function rankScores(players: readonly Player[], scores: Record<string, number>): RankedScore[] {
  const sorted = players
    .map((player) => ({
      id: player.id,
      name: player.name,
      score: scores[player.id] ?? 0,
    }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'en-GB'));

  let place = 1;
  return sorted.map((row, index) => {
    const previous = sorted[index - 1];
    if (previous && row.score < previous.score) {
      place = index + 1;
    }
    return { place, ...row };
  });
}

export function roundHeadline(name: string, role: Role, fooledCount: number): string {
  if (role === 'fib') {
    return fooledCount > 0 ? `${name} got away with it` : `${name} got caught`;
  }
  return `${name} told the truth`;
}
