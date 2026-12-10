import { suggestCovers } from '../src/game/covers';
import {
  crossedSecond,
  formatClock,
  holdCompleted,
  pauseClock,
  resumeClock,
  shouldHapticSecond,
  shouldHideSecret,
  startClock,
  tickClock,
} from '../src/game/clock';
import { drawFrom, freshDeck } from '../src/game/deck';
import {
  acknowledgeFetch,
  beginGame,
  chooseRealObject,
  confirmClaims,
  confirmRole,
  createGame,
  drawInterrogation,
  endGame,
  endInterrogation,
  hiderBeingJudged,
  lockVerdict,
  makeUpOwn,
  nextRound,
  pairsOf,
  readOwnFetch,
  readOwnRole,
  redrawFetch,
  revealRound,
  scoreRound,
  seatsFor,
  setBonus,
  setTypedClaim,
} from '../src/game/machine';
import { toSharedState } from '../src/game/public';
import { constantRng, mulberry32, secureSeedFromBytes, shuffle } from '../src/game/rng';
import { dealRole } from '../src/game/roles';
import { rankScores, roundHeadline, scorePair } from '../src/game/scoring';
import type { Rng } from '../src/game/rng';
import type { Catalog, GameConfig, GameState, Player, Verdict } from '../src/game/types';
import { GameError } from '../src/game/types';

function miniCatalog(fetchCount = 6, questionCount = 6): Catalog {
  const objects = [
    ...Array.from({ length: 6 }, (_, index) => ({
      id: `obj-${index}`,
      name: `object ${index}`,
      familyId: 'fam',
    })),
    ...Array.from({ length: 6 }, (_, index) => ({
      id: `other-${index}`,
      name: `other ${index}`,
      familyId: 'other',
    })),
  ];
  return {
    objects,
    interrogation: Array.from({ length: questionCount }, (_, index) => ({
      id: `q-${index}`,
      text: `Question ${index}`,
      type: 'sound',
    })),
    fetch: Array.from({ length: fetchCount }, (_, index) => ({
      id: `f-${index}`,
      text: `Fetch ${index}`,
    })),
  };
}

function players(count: number): Player[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `p${index + 1}`,
    name: `Player ${index + 1}`,
  }));
}

function config(overrides: Partial<GameConfig> = {}): GameConfig {
  return {
    mode: 'duel',
    players: players(2),
    rounds: 3,
    clockSeconds: 90,
    fibChance: 50,
    fetchCards: true,
    cardsPerPlayer: 3,
    ...overrides,
  };
}

function rate(seed: number, chance: 25 | 50 | 75, draws = 8000): number {
  const rng = mulberry32(seed);
  let fibs = 0;
  for (let index = 0; index < draws; index += 1) {
    if (dealRole(rng, chance) === 'fib') fibs += 1;
  }
  return fibs / draws;
}

function stringValues(value: unknown, found: string[] = []): string[] {
  if (typeof value === 'string') found.push(value);
  else if (Array.isArray(value)) value.forEach((item) => stringValues(item, found));
  else if (value && typeof value === 'object') {
    Object.values(value).forEach((item) => stringValues(item, found));
  }
  return found;
}

function objectKeys(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((item) => objectKeys(item, found));
  else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      found.push(key);
      objectKeys(child, found);
    }
  }
  return found;
}

function assertSecretsHidden(state: GameState, catalog: Catalog): void {
  const shared = toSharedState(state, catalog);
  expect(shared.exposed).toBeNull();
  expect(stringValues(shared).filter((item) => item === 'truth' || item === 'fib')).toEqual([]);
  expect(objectKeys(shared)).not.toEqual(
    expect.arrayContaining(['roles', 'verdicts', 'typedClaim', 'realObjectId', 'coverIds']),
  );
}

function playToScore(
  state: GameState,
  catalog: Catalog,
  rng: Rng,
  verdictFor: (askerId: string, hiderId: string) => Verdict,
  bonusAskers: string[] = [],
): GameState {
  let next = state;
  if (next.phase === 'fetch' && next.round) {
    for (const hiderId of [...next.round.hiderIds]) next = acknowledgeFetch(next, hiderId);
  }
  if (next.phase === 'roles' && next.round) {
    for (const hiderId of [...next.round.hiderIds]) {
      next = chooseRealObject(next, catalog, hiderId, 'obj-0', rng);
      const secret = readOwnRole(next, catalog, hiderId);
      if (secret.role === 'fib') next = makeUpOwn(next, hiderId, 'a secret pebble');
      next = confirmRole(next, hiderId);
    }
  }
  next = confirmClaims(next);
  next = endInterrogation(next);
  while (next.phase === 'verdicts' && next.round && next.round.secretQueue.length > 0) {
    const askerId = next.round.secretQueue[0] as string;
    const hiderId = hiderBeingJudged(next.round, askerId);
    next = lockVerdict(next, askerId, hiderId, verdictFor(askerId, hiderId));
  }
  expect(toSharedState(next, catalog).exposed).toBeNull();
  expect(() => revealRound({ ...next, phase: 'fetch' })).toThrow(GameError);
  next = revealRound(next);
  expect(toSharedState(next, catalog).exposed?.roles).toBeTruthy();
  for (const pair of pairsOf(next.round as NonNullable<GameState['round']>)) {
    if (bonusAskers.includes(pair.askerId)) {
      next = setBonus(next, pair.hiderId, pair.askerId, true);
    }
  }
  return scoreRound(next);
}

describe('randomness and roles', () => {
  test('the same seed repeats and a different seed does not', () => {
    const first = [0, 1, 2, 3].map(() => mulberry32(12)());
    const again = [0, 1, 2, 3].map(() => mulberry32(12)());
    expect(again).toEqual(first);
    expect(mulberry32(13)()).not.toBe(first[0]);
  });

  test('shuffle uses every item once', () => {
    const items = shuffle(mulberry32(4), ['a', 'b', 'c', 'd', 'e']);
    expect(items.slice().sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  test('a secure seed is built from four bytes', () => {
    expect(secureSeedFromBytes(new Uint8Array([1, 2, 3, 4]))).toBe(1 | (2 << 8) | (3 << 16) | (4 << 24));
    expect(() => secureSeedFromBytes(new Uint8Array([1]))).toThrow();
  });

  test('fib chance holds over many seeded draws', () => {
    expect(Math.abs(rate(1, 50) - 0.5)).toBeLessThan(0.03);
    expect(Math.abs(rate(2, 25) - 0.25)).toBeLessThan(0.03);
    expect(Math.abs(rate(3, 75) - 0.75)).toBeLessThan(0.03);
    expect(dealRole(constantRng(0), 25)).toBe('fib');
    expect(dealRole(constantRng(0.99), 75)).toBe('truth');
  });
});

describe('covers and cards', () => {
  test('covers come from the same family and skip the real object', () => {
    const catalog = miniCatalog();
    const covers = suggestCovers(catalog.objects, 'obj-0', mulberry32(9), 3);
    expect(covers).toHaveLength(3);
    expect(new Set(covers.map((item) => item.id)).size).toBe(3);
    for (const cover of covers) {
      expect(cover.familyId).toBe('fam');
      expect(cover.id).not.toBe('obj-0');
    }
    expect(() => suggestCovers(catalog.objects, 'missing', mulberry32(1))).toThrow(GameError);
  });

  test('a pack does not repeat a card until it is exhausted', () => {
    let deck = freshDeck(['a', 'b', 'c', 'd'], mulberry32(5));
    const seen: string[] = [];
    for (let index = 0; index < 4; index += 1) {
      const drawn = drawFrom(deck, mulberry32(6));
      deck = drawn.deck;
      seen.push(drawn.id);
    }
    expect(new Set(seen).size).toBe(4);
    const extra = drawFrom(deck, mulberry32(7));
    expect(['a', 'b', 'c', 'd']).toContain(extra.id);
  });
});

describe('scoring', () => {
  const cases: [string, Parameters<typeof scorePair>[0], string[]][] = [
    ['truth right', { hiderId: 'h', askerId: 'a', role: 'truth', verdict: 'truth', namedRealObject: false }, ['a:correct']],
    ['truth right bonus', { hiderId: 'h', askerId: 'a', role: 'truth', verdict: 'truth', namedRealObject: true }, ['a:correct', 'a:bonus']],
    ['truth wrong', { hiderId: 'h', askerId: 'a', role: 'truth', verdict: 'fib', namedRealObject: false }, []],
    ['truth wrong bonus', { hiderId: 'h', askerId: 'a', role: 'truth', verdict: 'fib', namedRealObject: true }, ['a:bonus']],
    ['fib caught', { hiderId: 'h', askerId: 'a', role: 'fib', verdict: 'fib', namedRealObject: false }, ['a:correct']],
    ['fib caught bonus', { hiderId: 'h', askerId: 'a', role: 'fib', verdict: 'fib', namedRealObject: true }, ['a:correct', 'a:bonus']],
    ['fib believed', { hiderId: 'h', askerId: 'a', role: 'fib', verdict: 'truth', namedRealObject: false }, ['h:fooled']],
    ['fib believed bonus', { hiderId: 'h', askerId: 'a', role: 'fib', verdict: 'truth', namedRealObject: true }, ['h:fooled', 'a:bonus']],
  ];

  test.each(cases)('%s', (_label, input, expected) => {
    expect(scorePair(input).map((award) => `${award.playerId}:${award.reason}`)).toEqual(expected);
  });

  test('ties share a place', () => {
    const ranked = rankScores(
      [
        { id: 'b', name: 'Noor', score: 0 },
        { id: 'a', name: 'Ava', score: 0 },
        { id: 'c', name: 'Sam', score: 0 },
      ].map(({ id, name }) => ({ id, name })),
      { a: 4, b: 4, c: 2 },
    );
    expect(ranked.map((row) => [row.place, row.name, row.score])).toEqual([
      [1, 'Ava', 4],
      [1, 'Noor', 4],
      [3, 'Sam', 2],
    ]);
  });

  test('headlines', () => {
    expect(roundHeadline('Ava', 'fib', 1)).toBe('Ava got away with it');
    expect(roundHeadline('Ava', 'fib', 0)).toBe('Ava got caught');
    expect(roundHeadline('Ava', 'truth', 0)).toBe('Ava told the truth');
  });
});

describe('clock and hold', () => {
  test('the countdown formats, pauses, and warns in the last ten seconds', () => {
    const clock = startClock(90);
    expect(formatClock(clock.remainingMs)).toBe('1:30');
    const ticked = tickClock(clock, 500);
    expect(ticked.remainingMs).toBe(89500);
    expect(pauseClock(ticked).running).toBe(false);
    expect(resumeClock(pauseClock(ticked)).running).toBe(true);
    const done = tickClock(clock, 90000);
    expect(done.remainingMs).toBe(0);
    expect(resumeClock(done).running).toBe(false);
    expect(formatClock(1)).toBe('0:01');
    expect(formatClock(0)).toBe('0:00');
    expect(crossedSecond(11000, 10000)).toBe(10);
    expect(crossedSecond(10500, 10400)).toBeNull();
    expect(shouldHapticSecond(10)).toBe(true);
    expect(shouldHapticSecond(11)).toBe(false);
    expect(shouldHapticSecond(0)).toBe(false);
  });

  test('hold and background rules', () => {
    expect(holdCompleted(699)).toBe(false);
    expect(holdCompleted(700)).toBe(true);
    expect(shouldHideSecret('active')).toBe(false);
    expect(shouldHideSecret('inactive')).toBe(true);
    expect(shouldHideSecret('background')).toBe(true);
  });
});

describe('round flow', () => {
  test('a duel walks setup to score without leaking secrets', () => {
    const catalog = miniCatalog();
    const rng = constantRng(0);
    let state = createGame(config());
    expect(state.phase).toBe('setup');
    state = beginGame(state, catalog, rng);
    expect(state.phase).toBe('fetch');
    assertSecretsHidden(state, catalog);
    const fetchSecret = readOwnFetch(state, catalog, 'p1');
    expect(Object.keys(fetchSecret).sort()).toEqual(['card', 'playerId']);
    expect(fetchSecret).not.toHaveProperty('role');
    expect(() => readOwnRole(state, catalog, 'p1')).toThrow(GameError);

    state = acknowledgeFetch(state, 'p1');
    state = acknowledgeFetch(state, 'p2');
    expect(state.phase).toBe('roles');
    state = chooseRealObject(state, catalog, 'p1', 'obj-0', rng);
    const role = readOwnRole(state, catalog, 'p1');
    expect(role.role).toBe('fib');
    expect(role.covers.every((item) => item.familyId === 'fam' && item.id !== 'obj-0')).toBe(true);
    expect(readOwnRole(state, catalog, 'p2').playerId).toBe('p2');
    state = makeUpOwn(state, 'p1', 'a secret pebble');
    assertSecretsHidden(state, catalog);
    expect(stringValues(toSharedState(state, catalog))).not.toContain('a secret pebble');

    state = playToScore(beginGame(createGame(config()), catalog, constantRng(0)), catalog, constantRng(0), () => 'truth');
    expect(state.phase).toBe('score');
    expect(state.scores).toEqual({ p1: 1, p2: 1 });
    expect(state.summary?.stories.every((story) => story.fooledCount === 1)).toBe(true);
    expect(stringValues(toSharedState(state, catalog))).toContain('a secret pebble');
  });

  test('truth calls and bonuses add up in a duel', () => {
    const catalog = miniCatalog();
    const state = playToScore(
      beginGame(createGame(config({ fetchCards: false })), catalog, constantRng(0.99)),
      catalog,
      constantRng(0.99),
      () => 'truth',
      ['p1', 'p2'],
    );
    expect(state.round?.roles.p1).toBe('truth');
    expect(state.scores).toEqual({ p1: 2, p2: 2 });
  });

  test('question cards respect the pack and the per-player limit', () => {
    const catalog = miniCatalog(4, 4);
    let state = beginGame(
      createGame(config({ fetchCards: false, cardsPerPlayer: 3 })),
      catalog,
      mulberry32(3),
    );
    state = confirmClaims(confirmRoleReady(state, catalog, mulberry32(4)));
    const seen: string[] = [];
    for (let index = 0; index < 3; index += 1) {
      state = drawInterrogation(state, catalog, 'p1', mulberry32(8));
      seen.push(state.round?.currentCardId ?? '');
    }
    expect(() => drawInterrogation(state, catalog, 'p1', mulberry32(8))).toThrow(/used their cards/);
    state = drawInterrogation(state, catalog, 'p2', mulberry32(8));
    seen.push(state.round?.currentCardId ?? '');
    expect(new Set(seen).size).toBe(4);
    expect(toSharedState(state, catalog).currentCardText).toMatch(/Question/);
    assertSecretsHidden(state, catalog);
  });

  test('fetch cards are not repeated for a hider until the pack is used', () => {
    const catalog = miniCatalog(3, 3);
    const rng = mulberry32(11);
    let state = beginGame(
      createGame(config({ mode: 'hotSeat', players: players(3), fetchCards: true, rounds: 'endless' })),
      catalog,
      rng,
    );
    const hiderId = state.round?.hiderIds[0] as string;
    const seen = [readOwnFetch(state, catalog, hiderId).card.id];
    for (let index = 0; index < 2; index += 1) {
      state = redrawFetch(state, hiderId, rng);
      seen.push(readOwnFetch(state, catalog, hiderId).card.id);
    }
    expect(new Set(seen).size).toBe(3);
    state = redrawFetch(state, hiderId, rng);
    expect(['f-0', 'f-1', 'f-2']).toContain(readOwnFetch(state, catalog, hiderId).card.id);
  });

  test('verdicts stay hidden until every asker has locked', () => {
    const catalog = miniCatalog();
    let state = beginGame(createGame(config({ fetchCards: false })), catalog, constantRng(0));
    state = confirmRoleReady(state, catalog, constantRng(0));
    state = endInterrogation(confirmClaims(state));
    state = lockVerdict(state, 'p1', 'p2', 'fib');
    assertSecretsHidden(state, catalog);
    expect(toSharedState(state, catalog).lockedAskerIds).toEqual(['p1']);
    expect(() => revealRound(state)).toThrow(/every call is locked/);
    state = lockVerdict(state, 'p2', 'p1', 'truth');
    assertSecretsHidden(state, catalog);
    state = revealRound(state);
    expect(toSharedState(state, catalog).exposed?.verdicts).toHaveLength(2);
  });

  test('three finite rounds then the game ends', () => {
    const catalog = miniCatalog();
    let state = beginGame(createGame(config({ fetchCards: false, rounds: 3 })), catalog, constantRng(0.99));
    for (let round = 0; round < 3; round += 1) {
      expect(state.roundIndex).toBe(round);
      state = playToScore(state, catalog, constantRng(0.99), () => 'fib');
      state = nextRound(state, catalog, constantRng(0.99));
    }
    expect(state.phase).toBe('finished');
    expect(state.round).toBeNull();
    expect(state.scores).toEqual({ p1: 0, p2: 0 });
  });

  test.each([3, 4, 5, 6])('hot seat with %i players rotates and can run on', (count) => {
    const catalog = miniCatalog();
    const group = players(count);
    let state = beginGame(
      createGame(config({ mode: 'hotSeat', players: group, fetchCards: false, rounds: 'endless' })),
      catalog,
      mulberry32(count),
    );
    for (let round = 0; round < count + 2; round += 1) {
      expect(state.phase).not.toBe('finished');
      expect(state.round?.hiderIds).toEqual([`p${(round % count) + 1}`]);
      expect(seatsFor('hotSeat', group, round).askerIds).toHaveLength(count - 1);
      state = playToScore(state, catalog, mulberry32(count + 1), () => 'truth');
      state = nextRound(state, catalog, mulberry32(count + 2));
    }
    state = endGame(playToScore(state, catalog, mulberry32(1), () => 'fib'));
    expect(state.phase).toBe('finished');
    expect(toSharedState(state, catalog).exposed).not.toBeNull();
  });

  test('a hot-seat fib is scored once per asker', () => {
    const catalog = miniCatalog();
    const state = playToScore(
      beginGame(
        createGame(config({ mode: 'hotSeat', players: players(3), fetchCards: false })),
        catalog,
        constantRng(0),
      ),
      catalog,
      constantRng(0),
      (askerId) => (askerId === 'p3' ? 'fib' : 'truth'),
      ['p3'],
    );
    expect(state.scores).toEqual({ p1: 1, p2: 0, p3: 2 });
  });

  test('setup rejects a bad table', () => {
    expect(() => createGame(config({ mode: 'duel', players: players(3) }))).toThrow(/two players/);
    expect(() => createGame(config({ mode: 'hotSeat', players: players(2) }))).toThrow(/3 to 6/);
    expect(() =>
      createGame(
        config({
          players: [
            { id: 'p1', name: 'Ava' },
            { id: 'p2', name: 'ava' },
          ],
        }),
      ),
    ).toThrow(/different names/);
  });
});

function confirmRoleReady(state: GameState, catalog: Catalog, rng: Rng): GameState {
  let next = state;
  if (next.phase === 'fetch' && next.round) {
    for (const hiderId of [...next.round.hiderIds]) next = acknowledgeFetch(next, hiderId);
  }
  if (!next.round) throw new Error('expected a round');
  for (const hiderId of [...next.round.hiderIds]) {
    next = chooseRealObject(next, catalog, hiderId, 'obj-1', rng);
    if (next.round?.roles[hiderId] === 'fib') next = makeUpOwn(next, hiderId, '');
    else next = setTypedClaim(next, hiderId, 'the truth');
    next = confirmRole(next, hiderId);
  }
  return next;
}
