import type { Catalog, GameState, Role, RoundSummary, Verdict } from './types';

/**
 * The only snapshot safe to render on a screen the whole table can see.
 * Roles, cover stories, real objects, typed claims, and verdicts stay out
 * until the reveal. After that, the table is allowed to see them.
 */
export interface SharedState {
  phase: GameState['phase'];
  roundIndex: number;
  mode: GameState['config']['mode'];
  rounds: GameState['config']['rounds'];
  clockSeconds: GameState['config']['clockSeconds'];
  fibChance: GameState['config']['fibChance'];
  fetchEnabled: boolean;
  cardLimit: number;
  players: { id: string; name: string }[];
  scores: Record<string, number>;
  hiderIds: string[];
  askerIds: string[];
  secretTurnId: string | null;
  cardsDrawn: Record<string, number>;
  currentCardText: string | null;
  lockedAskerIds: string[];
  exposed: ExposedRound | null;
}

export interface ExposedVerdict {
  askerId: string;
  hiderId: string;
  verdict: Verdict;
}

export interface ExposedRound {
  roles: Record<string, Role>;
  verdicts: ExposedVerdict[];
  summary: RoundSummary | null;
}

const EXPOSED_PHASES = new Set<GameState['phase']>(['reveal', 'score', 'finished']);

export function toSharedState(state: GameState, catalog: Catalog): SharedState {
  const round = state.round;
  const secretPhase =
    state.phase === 'fetch' || state.phase === 'roles' || state.phase === 'verdicts';
  const lockedAskerIds = round
    ? round.askerIds.filter((askerId) =>
        round.hiderIds
          .filter((hiderId) => hiderId !== askerId)
          .every((hiderId) => round.verdicts[`${askerId}>${hiderId}`] !== undefined),
      )
    : [];
  const currentCard = round?.currentCardId
    ? catalog.interrogation.find((card) => card.id === round.currentCardId)
    : undefined;

  let exposed: ExposedRound | null = null;
  if (EXPOSED_PHASES.has(state.phase) && round) {
    exposed = {
      roles: { ...round.roles },
      verdicts: Object.entries(round.verdicts).map(([key, verdict]) => {
        const [askerId, hiderId] = key.split('>');
        return { askerId: askerId ?? '', hiderId: hiderId ?? '', verdict };
      }),
      summary: state.summary,
    };
  } else if (state.phase === 'finished' && state.summary) {
    exposed = {
      roles: Object.fromEntries(state.summary.stories.map((story) => [story.hiderId, story.role])),
      verdicts: [],
      summary: state.summary,
    };
  }

  return {
    phase: state.phase,
    roundIndex: state.roundIndex,
    mode: state.config.mode,
    rounds: state.config.rounds,
    clockSeconds: state.config.clockSeconds,
    fibChance: state.config.fibChance,
    fetchEnabled: state.config.fetchCards,
    cardLimit: state.config.cardsPerPlayer,
    players: state.config.players.map((player) => ({ id: player.id, name: player.name })),
    scores: { ...state.scores },
    hiderIds: round ? [...round.hiderIds] : [],
    askerIds: round ? [...round.askerIds] : [],
    secretTurnId: secretPhase ? (round?.secretQueue[0] ?? null) : null,
    cardsDrawn: round ? { ...round.cardsDrawn } : {},
    currentCardText: currentCard?.text ?? null,
    lockedAskerIds,
    exposed,
  };
}
