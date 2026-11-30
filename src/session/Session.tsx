import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { track } from '../analytics';
import { loadCatalog } from '../content/load';
import {
  acknowledgeFetch,
  beginGame,
  chooseCover,
  chooseRealObject,
  confirmClaims,
  confirmRole,
  createGame,
  drawInterrogation,
  endGame,
  endInterrogation,
  lockVerdict,
  makeUpOwn,
  nextRound,
  redrawFetch,
  revealRound,
  scoreRound,
  setBonus,
  setTypedClaim,
} from '../game/machine';
import { mulberry32 } from '../game/rng';
import { secureSeed } from '../game/seed';
import type { Catalog, GameConfig, GameState, Verdict } from '../game/types';
import {
  defaultSettings,
  loadSettings,
  saveSettings,
  type StoredSettings,
} from '../storage/settings';

interface SessionValue {
  ready: boolean;
  settings: StoredSettings;
  state: GameState | null;
  catalog: Catalog;
  message: string | null;
  clearMessage: () => void;
  updateSettings: (next: StoredSettings, setting?: string) => void;
  start: (config: GameConfig) => void;
  leave: () => void;
  redrawFetch: (playerId: string) => void;
  acknowledgeFetch: (playerId: string) => void;
  chooseObject: (playerId: string, objectId: string) => void;
  chooseCover: (playerId: string, coverId: string) => void;
  makeOwn: (playerId: string, text: string) => void;
  setClaim: (playerId: string, text: string) => void;
  confirmRole: (playerId: string) => void;
  confirmClaims: () => void;
  drawCard: (playerId: string) => void;
  endQuestions: () => void;
  lockCall: (askerId: string, hiderId: string, verdict: Verdict) => void;
  reveal: () => void;
  markBonus: (hiderId: string, askerId: string, named: boolean) => void;
  score: () => void;
  next: () => void;
  finish: () => void;
}

const SessionContext = createContext<SessionValue | null>(null);
let appOpened = false;

export function SessionProvider({ children }: { children: ReactNode }) {
  const catalog = useMemo(() => loadCatalog(), []);
  const rng = useRef(mulberry32(1));
  const [settings, setSettings] = useState<StoredSettings>(defaultSettings);
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<GameState | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const previous = useRef<GameState['phase'] | null>(null);

  useEffect(() => {
    if (!appOpened) {
      appOpened = true;
      track('app_opened');
    }
    let live = true;
    loadSettings()
      .then((value) => {
        if (live) setSettings(value);
      })
      .finally(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!state) {
      previous.current = null;
      return;
    }
    if (previous.current !== 'score' && state.phase === 'score' && state.summary) {
      track('round_finished', {
        mode: state.config.mode,
        fooled_count: state.summary.stories.reduce((sum, story) => sum + story.fooledCount, 0),
        correct_count: state.summary.awards.filter((award) => award.reason === 'correct').length,
      });
    }
    if (previous.current !== 'finished' && state.phase === 'finished') {
      track('game_finished', { mode: state.config.mode, rounds: state.roundIndex + 1 });
    }
    previous.current = state.phase;
  }, [state]);

  function run(update: (current: GameState) => GameState) {
    setState((current) => {
      if (!current) return current;
      try {
        return update(current);
      } catch (error) {
        const text = error instanceof Error ? error.message : 'Try that again';
        setTimeout(() => setMessage(text), 0);
        return current;
      }
    });
  }

  const value: SessionValue = {
    ready,
    settings,
    state,
    catalog,
    message,
    clearMessage: () => setMessage(null),
    updateSettings: (next, setting) => {
      setSettings(next);
      void saveSettings(next);
      if (setting) track('settings_changed', { setting });
    },
    start: (config) => {
      rng.current = mulberry32(secureSeed());
      const begun = beginGame(createGame(config), catalog, rng.current);
      setState(begun);
      setMessage(null);
      const stored: StoredSettings = {
        ...settings,
        mode: config.mode,
        rounds: config.rounds,
        clockSeconds: config.clockSeconds,
        fibChance: config.fibChance,
        fetchCards: config.fetchCards,
      };
      setSettings(stored);
      void saveSettings(stored);
      track('game_started', {
        mode: config.mode,
        player_count: config.players.length,
        fib_chance: config.fibChance,
        fetch_cards: config.fetchCards,
      });
    },
    leave: () => {
      setState(null);
      setMessage(null);
    },
    redrawFetch: (playerId) => run((current) => redrawFetch(current, playerId, rng.current)),
    acknowledgeFetch: (playerId) => run((current) => acknowledgeFetch(current, playerId)),
    chooseObject: (playerId, objectId) =>
      run((current) => chooseRealObject(current, catalog, playerId, objectId, rng.current)),
    chooseCover: (playerId, coverId) => run((current) => chooseCover(current, playerId, coverId)),
    makeOwn: (playerId, text) => run((current) => makeUpOwn(current, playerId, text)),
    setClaim: (playerId, text) => run((current) => setTypedClaim(current, playerId, text)),
    confirmRole: (playerId) => run((current) => confirmRole(current, playerId)),
    confirmClaims: () => run((current) => confirmClaims(current)),
    drawCard: (playerId) => run((current) => drawInterrogation(current, catalog, playerId, rng.current)),
    endQuestions: () => run((current) => endInterrogation(current)),
    lockCall: (askerId, hiderId, verdict) =>
      run((current) => lockVerdict(current, askerId, hiderId, verdict)),
    reveal: () => run((current) => revealRound(current)),
    markBonus: (hiderId, askerId, named) =>
      run((current) => setBonus(current, hiderId, askerId, named)),
    score: () => run((current) => scoreRound(current)),
    next: () => run((current) => nextRound(current, catalog, rng.current)),
    finish: () => run((current) => endGame(current)),
  };

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('Session missing');
  return value;
}
