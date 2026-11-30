import { suggestCovers } from './covers';
import { drawFrom, freshDeck } from './deck';
import { dealRole } from './roles';
import type { Rng } from './rng';
import { scorePair } from './scoring';
import type {
  Award,
  Catalog,
  CoverChoice,
  FetchSecret,
  FibChance,
  GameConfig,
  GameMode,
  GameState,
  HiderStory,
  Player,
  ResolvedConfig,
  RoleSecret,
  RoundLength,
  RoundState,
  RoundSummary,
  Verdict,
} from './types';
import { GameError } from './types';

const ROUND_LENGTHS: readonly RoundLength[] = [3, 5, 7, 'endless'];
const CLOCKS = [30, 60, 90, 120, 'off'] as const;
const CHANCES: readonly FibChance[] = [25, 50, 75];

export function pairKey(askerId: string, hiderId: string): string {
  return `${askerId}>${hiderId}`;
}

export function pairsOf(round: RoundState): { askerId: string; hiderId: string }[] {
  const pairs: { askerId: string; hiderId: string }[] = [];
  for (const askerId of round.askerIds) {
    for (const hiderId of round.hiderIds) {
      if (askerId !== hiderId) {
        pairs.push({ askerId, hiderId });
      }
    }
  }
  return pairs;
}

export function hiderBeingJudged(round: RoundState, askerId: string): string {
  const hiders = round.hiderIds.filter((id) => id !== askerId);
  if (hiders.length !== 1) {
    throw new GameError('Each person judges exactly one hider');
  }
  return hiders[0] as string;
}

export function seatsFor(
  mode: GameMode,
  players: readonly Player[],
  roundIndex: number,
): { hiderIds: string[]; askerIds: string[] } {
  const ids = players.map((player) => player.id);
  if (mode === 'duel') {
    return { hiderIds: ids, askerIds: ids };
  }
  const hiderId = ids[roundIndex % ids.length] as string;
  return { hiderIds: [hiderId], askerIds: ids.filter((id) => id !== hiderId) };
}

export function sanitiseClaim(text: string): string | null {
  const clean = text.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  return clean.length > 0 ? clean : null;
}

export function assertConfig(config: GameConfig): void {
  const count = config.players.length;
  if (config.mode === 'duel' && count !== 2) {
    throw new GameError('Duel needs two players');
  }
  if (config.mode === 'hotSeat' && (count < 3 || count > 6)) {
    throw new GameError('Hot seat needs 3 to 6 players');
  }
  const names = config.players.map((player) => player.name.trim());
  if (names.some((name) => name.length === 0 || name.length > 16)) {
    throw new GameError('Names must be 1 to 16 characters');
  }
  if (new Set(names.map((name) => name.toLocaleLowerCase('en-GB'))).size !== names.length) {
    throw new GameError('Use different names so the pass is clear');
  }
  if (new Set(config.players.map((player) => player.id)).size !== count) {
    throw new GameError('Player ids must be unique');
  }
  if (!ROUND_LENGTHS.includes(config.rounds)) {
    throw new GameError('Rounds must be 3, 5, 7, or endless');
  }
  if (!CLOCKS.includes(config.clockSeconds)) {
    throw new GameError('Clock is not a supported length');
  }
  if (!CHANCES.includes(config.fibChance)) {
    throw new GameError('Fib chance must be 25, 50, or 75');
  }
  const limit = config.cardsPerPlayer ?? 3;
  if (!Number.isInteger(limit) || limit < 1) {
    throw new GameError('Card limit must be at least 1');
  }
}

function resolveConfig(config: GameConfig): ResolvedConfig {
  assertConfig(config);
  return {
    ...config,
    players: config.players.map((player) => ({ id: player.id, name: player.name.trim() })),
    cardsPerPlayer: config.cardsPerPlayer ?? 3,
  };
}

function zeroScores(players: readonly Player[]): Record<string, number> {
  return Object.fromEntries(players.map((player) => [player.id, 0]));
}

function blankRoundMaps(ids: readonly string[]): {
  realObjectId: Record<string, string | null>;
  coverIds: Record<string, string[]>;
  coverChoice: Record<string, CoverChoice | null>;
  chosenCoverId: Record<string, string | null>;
  typedClaim: Record<string, string | null>;
  fetchCardId: Record<string, string | null>;
  cardsDrawn: Record<string, number>;
} {
  return {
    realObjectId: Object.fromEntries(ids.map((id) => [id, null])),
    coverIds: Object.fromEntries(ids.map((id) => [id, []])),
    coverChoice: Object.fromEntries(ids.map((id) => [id, null])),
    chosenCoverId: Object.fromEntries(ids.map((id) => [id, null])),
    typedClaim: Object.fromEntries(ids.map((id) => [id, null])),
    fetchCardId: Object.fromEntries(ids.map((id) => [id, null])),
    cardsDrawn: Object.fromEntries(ids.map((id) => [id, 0])),
  };
}

function requireRound(state: GameState): RoundState {
  if (!state.round) {
    throw new GameError('There is no round in play');
  }
  return state.round;
}

function requirePhase(state: GameState, phase: GameState['phase']): RoundState {
  if (state.phase !== phase) {
    throw new GameError(`That only happens during ${phase}`);
  }
  return requireRound(state);
}

function requireQueueHead(round: RoundState, playerId: string): void {
  if (round.secretQueue[0] !== playerId) {
    throw new GameError('It is not that player’s turn');
  }
}

export function createGame(config: GameConfig): GameState {
  const resolved = resolveConfig(config);
  return {
    config: resolved,
    phase: 'setup',
    roundIndex: 0,
    scores: zeroScores(resolved.players),
    interrogationDeck: { draw: [], discard: [] },
    fetchDeck: { draw: [], discard: [] },
    round: null,
    summary: null,
  };
}

function openRound(state: GameState, catalog: Catalog, rng: Rng, roundIndex: number): GameState {
  const { hiderIds, askerIds } = seatsFor(state.config.mode, state.config.players, roundIndex);
  const roles = Object.fromEntries(
    hiderIds.map((id) => [id, dealRole(rng, state.config.fibChance)]),
  ) as Record<string, RoundState['roles'][string]>;
  const maps = blankRoundMaps(state.config.players.map((player) => player.id));
  let fetchDeck = state.fetchDeck;
  if (state.config.fetchCards) {
    for (const hiderId of hiderIds) {
      const drawn = drawFrom(fetchDeck, rng);
      fetchDeck = drawn.deck;
      maps.fetchCardId[hiderId] = drawn.id;
    }
  }
  const round: RoundState = {
    hiderIds,
    askerIds,
    roles,
    ...maps,
    verdicts: {},
    bonuses: {},
    currentCardId: null,
    secretQueue: [...hiderIds],
  };
  return {
    ...state,
    phase: state.config.fetchCards ? 'fetch' : 'roles',
    roundIndex,
    fetchDeck,
    round,
    summary: null,
  };
}

export function beginGame(state: GameState, catalog: Catalog, rng: Rng): GameState {
  if (state.phase !== 'setup') {
    throw new GameError('The game has already started');
  }
  return openRound(
    {
      ...state,
      interrogationDeck: freshDeck(
        catalog.interrogation.map((card) => card.id),
        rng,
      ),
      fetchDeck: freshDeck(
        catalog.fetch.map((card) => card.id),
        rng,
      ),
    },
    catalog,
    rng,
    0,
  );
}

export function redrawFetch(state: GameState, playerId: string, rng: Rng): GameState {
  const round = requirePhase(state, 'fetch');
  if (!round.hiderIds.includes(playerId)) {
    throw new GameError('Only a hider draws a fetch card');
  }
  const drawn = drawFrom(state.fetchDeck, rng);
  return {
    ...state,
    fetchDeck: drawn.deck,
    round: {
      ...round,
      fetchCardId: { ...round.fetchCardId, [playerId]: drawn.id },
    },
  };
}

export function acknowledgeFetch(state: GameState, playerId: string): GameState {
  const round = requirePhase(state, 'fetch');
  requireQueueHead(round, playerId);
  const secretQueue = round.secretQueue.slice(1);
  if (secretQueue.length > 0) {
    return { ...state, round: { ...round, secretQueue } };
  }
  return {
    ...state,
    phase: 'roles',
    round: { ...round, secretQueue: [...round.hiderIds] },
  };
}

export function readOwnFetch(state: GameState, catalog: Catalog, playerId: string): FetchSecret {
  const round = requirePhase(state, 'fetch');
  if (!round.hiderIds.includes(playerId)) {
    throw new GameError('Only a hider has a fetch card');
  }
  const cardId = round.fetchCardId[playerId];
  const card = catalog.fetch.find((item) => item.id === cardId);
  if (!card) {
    throw new GameError('That fetch card is missing');
  }
  return { playerId, card: { id: card.id, text: card.text } };
}

export function chooseRealObject(
  state: GameState,
  catalog: Catalog,
  playerId: string,
  objectId: string,
  rng: Rng,
): GameState {
  const round = requirePhase(state, 'roles');
  if (!round.hiderIds.includes(playerId)) {
    throw new GameError('Only a hider chooses an object');
  }
  const covers = suggestCovers(catalog.objects, objectId, rng, 3);
  return {
    ...state,
    round: {
      ...round,
      realObjectId: { ...round.realObjectId, [playerId]: objectId },
      coverIds: { ...round.coverIds, [playerId]: covers.map((item) => item.id) },
      coverChoice: { ...round.coverChoice, [playerId]: null },
      chosenCoverId: { ...round.chosenCoverId, [playerId]: null },
    },
  };
}

export function chooseCover(state: GameState, playerId: string, coverId: string): GameState {
  const round = requirePhase(state, 'roles');
  const covers = round.coverIds[playerId] ?? [];
  if (!covers.includes(coverId)) {
    throw new GameError('That is not one of the suggestions');
  }
  return {
    ...state,
    round: {
      ...round,
      coverChoice: { ...round.coverChoice, [playerId]: 'suggestion' },
      chosenCoverId: { ...round.chosenCoverId, [playerId]: coverId },
      typedClaim: { ...round.typedClaim, [playerId]: null },
    },
  };
}

export function makeUpOwn(state: GameState, playerId: string, typed: string): GameState {
  const round = requirePhase(state, 'roles');
  if (!round.hiderIds.includes(playerId)) {
    throw new GameError('Only a hider can make up a claim');
  }
  return {
    ...state,
    round: {
      ...round,
      coverChoice: { ...round.coverChoice, [playerId]: 'own' },
      chosenCoverId: { ...round.chosenCoverId, [playerId]: null },
      typedClaim: { ...round.typedClaim, [playerId]: sanitiseClaim(typed) },
    },
  };
}

export function setTypedClaim(state: GameState, playerId: string, text: string): GameState {
  const round = requirePhase(state, 'roles');
  if (!round.hiderIds.includes(playerId)) {
    throw new GameError('Only a hider can jot a claim');
  }
  return {
    ...state,
    round: {
      ...round,
      typedClaim: { ...round.typedClaim, [playerId]: sanitiseClaim(text) },
    },
  };
}

export function confirmRole(state: GameState, playerId: string): GameState {
  const round = requirePhase(state, 'roles');
  requireQueueHead(round, playerId);
  if (!round.realObjectId[playerId]) {
    throw new GameError('Choose the object you actually brought');
  }
  if (round.roles[playerId] === 'fib' && !round.coverChoice[playerId]) {
    throw new GameError('Pick a cover story, or make up your own');
  }
  const secretQueue = round.secretQueue.slice(1);
  if (secretQueue.length > 0) {
    return { ...state, round: { ...round, secretQueue } };
  }
  return { ...state, phase: 'claims', round: { ...round, secretQueue: [] } };
}

export function readOwnRole(state: GameState, catalog: Catalog, playerId: string): RoleSecret {
  const round = requirePhase(state, 'roles');
  if (!round.hiderIds.includes(playerId)) {
    throw new GameError('Only a hider has a secret role');
  }
  const role = round.roles[playerId];
  if (!role) {
    throw new GameError('That role is missing');
  }
  const covers = (round.coverIds[playerId] ?? [])
    .map((id) => catalog.objects.find((item) => item.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  return {
    playerId,
    role,
    realObjectId: round.realObjectId[playerId] ?? null,
    covers,
    coverChoice: round.coverChoice[playerId] ?? null,
    chosenCoverId: round.chosenCoverId[playerId] ?? null,
    typedClaim: round.typedClaim[playerId] ?? null,
  };
}

export function confirmClaims(state: GameState): GameState {
  requirePhase(state, 'claims');
  return { ...state, phase: 'interrogation' };
}

export function drawInterrogation(
  state: GameState,
  catalog: Catalog,
  playerId: string,
  rng: Rng,
): GameState {
  const round = requirePhase(state, 'interrogation');
  if (!state.config.players.some((player) => player.id === playerId)) {
    throw new GameError('That player is not in this game');
  }
  const drawnCount = round.cardsDrawn[playerId] ?? 0;
  if (drawnCount >= state.config.cardsPerPlayer) {
    throw new GameError('That player has used their cards for this round');
  }
  if (!catalog.interrogation.some((card) => card.id.length > 0)) {
    throw new GameError('There are no question cards');
  }
  const drawn = drawFrom(state.interrogationDeck, rng);
  return {
    ...state,
    interrogationDeck: drawn.deck,
    round: {
      ...round,
      currentCardId: drawn.id,
      cardsDrawn: { ...round.cardsDrawn, [playerId]: drawnCount + 1 },
    },
  };
}

export function endInterrogation(state: GameState): GameState {
  const round = requirePhase(state, 'interrogation');
  return {
    ...state,
    phase: 'verdicts',
    round: { ...round, secretQueue: [...round.askerIds] },
  };
}

export function lockVerdict(
  state: GameState,
  askerId: string,
  hiderId: string,
  verdict: Verdict,
): GameState {
  const round = requirePhase(state, 'verdicts');
  requireQueueHead(round, askerId);
  const expected = hiderBeingJudged(round, askerId);
  if (hiderId !== expected) {
    throw new GameError('That is not the person you are judging');
  }
  const key = pairKey(askerId, hiderId);
  if (round.verdicts[key]) {
    throw new GameError('That call is already locked');
  }
  return {
    ...state,
    round: {
      ...round,
      verdicts: { ...round.verdicts, [key]: verdict },
      secretQueue: round.secretQueue.slice(1),
    },
  };
}

export function revealRound(state: GameState): GameState {
  const round = requirePhase(state, 'verdicts');
  if (round.secretQueue.length > 0) {
    throw new GameError('Wait until every call is locked');
  }
  for (const pair of pairsOf(round)) {
    if (!round.verdicts[pairKey(pair.askerId, pair.hiderId)]) {
      throw new GameError('Wait until every call is locked');
    }
  }
  return { ...state, phase: 'reveal' };
}

export function setBonus(
  state: GameState,
  hiderId: string,
  askerId: string,
  namedRealObject: boolean,
): GameState {
  const round = requirePhase(state, 'reveal');
  const known = pairsOf(round).some((pair) => pair.hiderId === hiderId && pair.askerId === askerId);
  if (!known) {
    throw new GameError('That pair is not in this round');
  }
  return {
    ...state,
    round: {
      ...round,
      bonuses: { ...round.bonuses, [pairKey(askerId, hiderId)]: namedRealObject },
    },
  };
}

function summarise(round: RoundState, roundIndex: number): RoundSummary {
  const awards: Award[] = [];
  for (const pair of pairsOf(round)) {
    const role = round.roles[pair.hiderId];
    const verdict = round.verdicts[pairKey(pair.askerId, pair.hiderId)];
    if (!role || !verdict) {
      throw new GameError('Cannot score a round with a missing call');
    }
    awards.push(
      ...scorePair({
        hiderId: pair.hiderId,
        askerId: pair.askerId,
        role,
        verdict,
        namedRealObject: round.bonuses[pairKey(pair.askerId, pair.hiderId)] === true,
      }),
    );
  }
  const stories: HiderStory[] = round.hiderIds.map((hiderId) => {
    const role = round.roles[hiderId] as HiderStory['role'];
    let fooledCount = 0;
    let caughtCount = 0;
    for (const pair of pairsOf(round)) {
      if (pair.hiderId !== hiderId) continue;
      const verdict = round.verdicts[pairKey(pair.askerId, pair.hiderId)];
      if (role === 'fib' && verdict === 'truth') fooledCount += 1;
      if (role === 'fib' && verdict === 'fib') caughtCount += 1;
    }
    return {
      hiderId,
      role,
      typedClaim: round.typedClaim[hiderId] ?? null,
      fooledCount,
      caughtCount,
    };
  });
  return { roundIndex, stories, awards };
}

export function scoreRound(state: GameState): GameState {
  const round = requirePhase(state, 'reveal');
  const summary = summarise(round, state.roundIndex);
  const scores = { ...state.scores };
  for (const award of summary.awards) {
    scores[award.playerId] = (scores[award.playerId] ?? 0) + award.points;
  }
  return { ...state, phase: 'score', scores, summary };
}

export function nextRound(state: GameState, catalog: Catalog, rng: Rng): GameState {
  if (state.phase !== 'score') {
    throw new GameError('Finish the reveal before the next round');
  }
  const upcoming = state.roundIndex + 1;
  if (state.config.rounds !== 'endless' && upcoming >= state.config.rounds) {
    return { ...state, phase: 'finished', round: null };
  }
  return openRound(state, catalog, rng, upcoming);
}

export function endGame(state: GameState): GameState {
  if (state.phase !== 'score' && state.phase !== 'finished') {
    throw new GameError('End the game from the scoreboard');
  }
  return { ...state, phase: 'finished', round: null };
}

export function playerName(state: GameState, playerId: string): string {
  return state.config.players.find((player) => player.id === playerId)?.name ?? 'Player';
}
